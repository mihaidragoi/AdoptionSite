public interface IFileStorageService
{
    Task<Result<bool>> UploadProfilePicture(int userId, IFormFile file);
    Result<bool> DeleteProfilePicture(int userId);
    Result<(Stream Stream, string ContentType)> GetProfilePicture(int userId);
}
