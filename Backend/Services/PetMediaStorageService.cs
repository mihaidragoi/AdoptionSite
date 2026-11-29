using System.Buffers.Binary;
using System.Text;

public class PetMediaStorageService(IWebHostEnvironment environment)
{
    public const long MaxFileSize = 12 * 1024 * 1024;
    public const string UrlPrefix = "/api/media/";

    private static readonly Dictionary<string, (MediaType Type, string ContentType)> Formats = new()
    {
        [".jpg"] = (MediaType.Image, "image/jpeg"),
        [".jpeg"] = (MediaType.Image, "image/jpeg"),
        [".png"] = (MediaType.Image, "image/png"),
        [".webp"] = (MediaType.Image, "image/webp"),
        [".mp4"] = (MediaType.Video, "video/mp4"),
    };

    private static readonly string[] ForbiddenMarkers =
        ["<script", "<?php", "<html", "<iframe", "javascript:", "<svg", "eval("];

    private static readonly byte[] PngEnd = [0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82];
    private static readonly byte[] JpegEnd = [0xFF, 0xD9];

    private readonly string _folder = Path.Combine(environment.ContentRootPath, "uploads", "pets");

    public static bool IsAllowedUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url) || url.Length > 500)
            return false;

        url = url.Trim();
        if (url.StartsWith(UrlPrefix))
            return IsSafeFileName(url[UrlPrefix.Length..]);

        return Uri.TryCreate(url, UriKind.Absolute, out var uri)
            && uri.Scheme == Uri.UriSchemeHttps;
    }

    public async Task<Result<UploadedMediaDto>> Upload(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!Formats.TryGetValue(extension, out var format))
            return Result<UploadedMediaDto>.Failure("BadMediaFormat");

        if (file.Length == 0 || file.Length > MaxFileSize)
            return Result<UploadedMediaDto>.Failure("BadMediaSize");

        byte[] data;
        using (var buffer = new MemoryStream())
        {
            await file.CopyToAsync(buffer);
            data = buffer.ToArray();
        }

        if (data.Length > MaxFileSize)
            return Result<UploadedMediaDto>.Failure("BadMediaSize");

        if (!HasValidStructure(data, extension) || ContainsHiddenCode(data))
            return Result<UploadedMediaDto>.Failure("InvalidMedia");

        Directory.CreateDirectory(_folder);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        await File.WriteAllBytesAsync(Path.Combine(_folder, fileName), data);

        return Result<UploadedMediaDto>.Success(
            new UploadedMediaDto(UrlPrefix + fileName, format.Type.ToString()));
    }

    public Result<(string Path, string ContentType)> Get(string fileName)
    {
        if (!IsSafeFileName(fileName))
            return Result<(string, string)>.Failure("MediaNotFound");

        var path = Path.Combine(_folder, fileName);
        if (!File.Exists(path))
            return Result<(string, string)>.Failure("MediaNotFound");

        var contentType = Formats[Path.GetExtension(fileName).ToLowerInvariant()].ContentType;
        return Result<(string, string)>.Success((path, contentType));
    }

    public void DeleteIfLocal(string url)
    {
        if (!url.StartsWith(UrlPrefix))
            return;

        var fileName = url[UrlPrefix.Length..];
        if (!IsSafeFileName(fileName))
            return;

        var path = Path.Combine(_folder, fileName);
        if (File.Exists(path))
            File.Delete(path);
    }

    private static bool IsSafeFileName(string fileName)
    {
        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        var name = Path.GetFileNameWithoutExtension(fileName);
        return Formats.ContainsKey(extension)
            && name.Length == 32
            && name.All(Uri.IsHexDigit);
    }

    private static bool HasValidStructure(byte[] data, string extension)
    {
        if (data.Length < 16)
            return false;

        return extension switch
        {
            ".jpg" or ".jpeg" => data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF && EndsWith(data, JpegEnd),
            ".png" => data[0] == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47 && EndsWith(data, PngEnd),
            ".webp" => IsValidWebp(data),
            ".mp4" => IsValidMp4(data),
            _ => false
        };
    }

    private static bool IsValidWebp(byte[] data)
    {
        var isRiff = data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
            && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P';
        if (!isRiff)
            return false;

        var declaredSize = BinaryPrimitives.ReadUInt32LittleEndian(data.AsSpan(4, 4));
        return declaredSize + 8L == data.Length;
    }

    private static bool IsValidMp4(byte[] data)
    {
        if (data[4] != 'f' || data[5] != 't' || data[6] != 'y' || data[7] != 'p')
            return false;

        long offset = 0;
        while (offset < data.Length)
        {
            if (offset + 8 > data.Length)
                return false;

            long size = BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan((int)offset, 4));
            for (var i = 4; i < 8; i++)
            {
                var c = data[offset + i];
                if (c < 0x20 || c > 0x7E)
                    return false;
            }

            if (size == 1)
            {
                if (offset + 16 > data.Length)
                    return false;
                size = (long)BinaryPrimitives.ReadUInt64BigEndian(data.AsSpan((int)offset + 8, 8));
            }
            else if (size == 0)
            {
                size = data.Length - offset;
            }

            if (size < 8 || offset + size > data.Length)
                return false;

            offset += size;
        }

        return offset == data.Length;
    }

    private static bool EndsWith(byte[] data, byte[] marker)
    {
        var index = data.AsSpan().LastIndexOf(marker.AsSpan());
        return index >= 0 && index + marker.Length == data.Length;
    }

    private static bool ContainsHiddenCode(byte[] data)
    {
        var text = Encoding.Latin1.GetString(data);
        return ForbiddenMarkers.Any(marker => text.Contains(marker, StringComparison.OrdinalIgnoreCase));
    }
}
