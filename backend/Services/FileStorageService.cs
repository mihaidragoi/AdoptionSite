public class FileStorageService(Db db, IWebHostEnvironment environment) : IFileStorageService
{
    // Nu permitem fisiere mai mari de 12 MB.
    public const long MaxFileSize = 12 * 1024 * 1024;

    // Doar extensiile aprobate sunt acceptate.
    public static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png"];

    private readonly string _folder = Path.Combine(environment.ContentRootPath, "uploads", "profile_pictures");

    public static string? ValidateFile(string fileName, long length)
    {
        if (length == 0 || length > MaxFileSize)
            return "BadFileSize";

        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(extension))
            return "BadFileFormat";

        return null;
    }

    // Protectie impotriva steganografiei si a fisierelor falsificate:
    // 1. Verificam "magic bytes" (semnatura binara reala JPEG / PNG).
    // 2. Verificam sa nu existe date ascunse lipite dupa marker-ul de final al imaginii
    //    (FF D9 pentru JPEG, chunk-ul IEND pentru PNG).
    // 3. Verificam sa nu contina tag-uri de script ascunse in metadate/comentarii.
    public static bool IsSafeImage(byte[] data, string extension)
    {
        if (data.Length < 12)
            return false;

        if (extension is ".jpg" or ".jpeg")
        {
            var validHeader = data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF;
            var endIndex = FindLastSequence(data, [0xFF, 0xD9]);
            if (!validHeader || endIndex < 0 || endIndex + 2 < data.Length)
                return false;
        }
        else if (extension == ".png")
        {
            byte[] pngHeader = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
            byte[] iend = [0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82];

            var validHeader = data.AsSpan(0, 8).SequenceEqual(pngHeader);
            var endIndex = FindLastSequence(data, iend);
            if (!validHeader || endIndex < 0 || endIndex + iend.Length < data.Length)
                return false;
        }
        else
        {
            return false;
        }

        var text = System.Text.Encoding.Latin1.GetString(data);
        if (text.Contains("<script", StringComparison.OrdinalIgnoreCase)
            || text.Contains("<?php", StringComparison.OrdinalIgnoreCase))
            return false;

        return true;
    }

    private static int FindLastSequence(byte[] data, byte[] pattern)
    {
        for (var i = data.Length - pattern.Length; i >= 0; i--)
        {
            if (data.AsSpan(i, pattern.Length).SequenceEqual(pattern))
                return i;
        }
        return -1;
    }

    public async Task<Result<bool>> UploadProfilePicture(int userId, IFormFile file)
    {
        if (await db.Users.FindAsync(userId) is null)
            return Result<bool>.Failure("UserNotFound");

        var error = ValidateFile(file.FileName, file.Length);
        if (error is not null)
            return Result<bool>.Failure(error);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

        using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();

        if (!IsSafeImage(bytes, extension))
            return Result<bool>.Failure("InvalidImage");

        Directory.CreateDirectory(_folder);
        DeleteProfilePicture(userId);

        var filePath = Path.Combine(_folder, $"{userId}{extension}");
        await File.WriteAllBytesAsync(filePath, bytes);

        return Result<bool>.Success(true);
    }

    public Result<bool> DeleteProfilePicture(int userId)
    {
        foreach (var ext in AllowedExtensions)
        {
            var path = Path.Combine(_folder, $"{userId}{ext}");
            if (File.Exists(path))
                File.Delete(path);
        }

        return Result<bool>.Success(true);
    }

    public Result<(Stream Stream, string ContentType)> GetProfilePicture(int userId)
    {
        foreach (var ext in AllowedExtensions)
        {
            var path = Path.Combine(_folder, $"{userId}{ext}");
            if (!File.Exists(path))
                continue;

            var contentType = ext == ".png" ? "image/png" : "image/jpeg";
            Stream stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
            return Result<(Stream, string)>.Success((stream, contentType));
        }

        return Result<(Stream, string)>.Failure("ProfilePictureNotFound");
    }
}
