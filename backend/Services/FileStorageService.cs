public class FileStorageService(Db db, IWebHostEnvironment environment) : IFileStorageService
{
    public const long MaxFileSize = 12 * 1024 * 1024;

    public static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png"];

    private static readonly byte[] PngHeader = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    private static readonly byte[] PngEnd = [0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82];
    private static readonly byte[] JpegEnd = [0xFF, 0xD9];

    private readonly string _folder = Path.Combine(environment.ContentRootPath, "uploads", "profile_pictures");

    public static string? ValidateFile(string fileName, long length)
    {
        if (length == 0 || length > MaxFileSize)
            return "BadFileSize";

        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        return AllowedExtensions.Contains(extension) ? null : "BadFileFormat";
    }

    public static bool IsSafeImage(byte[] data, string extension)
    {
        if (data.Length < 12)
            return false;

        var isValid = extension switch
        {
            ".jpg" or ".jpeg" => data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF && EndsWith(data, JpegEnd),
            ".png" => data.AsSpan().StartsWith(PngHeader.AsSpan()) && EndsWith(data, PngEnd),
            _ => false
        };

        if (!isValid)
            return false;

        var text = System.Text.Encoding.Latin1.GetString(data);
        return !text.Contains("<script", StringComparison.OrdinalIgnoreCase)
            && !text.Contains("<?php", StringComparison.OrdinalIgnoreCase);
    }

    private static bool EndsWith(byte[] data, byte[] marker)
    {
        var index = data.AsSpan().LastIndexOf(marker.AsSpan());
        return index >= 0 && index + marker.Length == data.Length;
    }

    public async Task<Result<bool>> UploadProfilePicture(int userId, IFormFile file)
    {
        if (await db.Users.FindAsync(userId) is null)
            return Result<bool>.Failure("UserNotFound");

        var error = ValidateFile(file.FileName, file.Length);
        if (error is not null)
            return Result<bool>.Failure(error);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        using var stream = new MemoryStream();
        await file.CopyToAsync(stream);
        var bytes = stream.ToArray();

        if (!IsSafeImage(bytes, extension))
            return Result<bool>.Failure("InvalidImage");

        Directory.CreateDirectory(_folder);
        DeleteProfilePicture(userId);

        await File.WriteAllBytesAsync(PicturePath(userId, extension), bytes);
        return Result<bool>.Success(true);
    }

    public Result<bool> DeleteProfilePicture(int userId)
    {
        foreach (var extension in AllowedExtensions)
        {
            var path = PicturePath(userId, extension);
            if (File.Exists(path))
                File.Delete(path);
        }

        return Result<bool>.Success(true);
    }

    public Result<(Stream Stream, string ContentType)> GetProfilePicture(int userId)
    {
        foreach (var extension in AllowedExtensions)
        {
            var path = PicturePath(userId, extension);
            if (!File.Exists(path))
                continue;

            var contentType = extension == ".png" ? "image/png" : "image/jpeg";
            Stream stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
            return Result<(Stream, string)>.Success((stream, contentType));
        }

        return Result<(Stream, string)>.Failure("ProfilePictureNotFound");
    }

    private string PicturePath(int userId, string extension) => Path.Combine(_folder, $"{userId}{extension}");
}
