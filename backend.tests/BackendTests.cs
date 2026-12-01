using Xunit;

public class BackendTests
{
    [Fact]
    public void NormalizeEmail_TrimsAndLowercases() =>
        Assert.Equal("ana@mail.com", UserValidation.NormalizeEmail("  Ana@Mail.COM "));

    [Fact]
    public void IsValidPhone_ChecksInternationalFormat()
    {
        Assert.True(UserValidation.IsValidPhone("+40722123456"));
        Assert.False(UserValidation.IsValidPhone("0722"));
    }

    [Fact]
    public void IsValidPassword_RequiresMinimumLength()
    {
        Assert.True(UserValidation.IsValidPassword("parola123"));
        Assert.False(UserValidation.IsValidPassword("12345"));
    }

    [Fact]
    public void ValidateFile_AcceptsValidPng() =>
        Assert.Null(FileStorageService.ValidateFile("avatar.png", 1024));

    [Fact]
    public void ValidateFile_RejectsExecutableExtension() =>
        Assert.Equal("BadFileFormat", FileStorageService.ValidateFile("script.exe", 1024));

    [Fact]
    public void IsAllowedUrl_RequiresHttpsForExternalLinks()
    {
        Assert.True(PetMediaStorageService.IsAllowedUrl("https://example.com/dog.jpg"));
        Assert.False(PetMediaStorageService.IsAllowedUrl("http://example.com/dog.jpg"));
    }

    [Fact]
    public void OpeningHours_ReturnsNullOnSunday() =>
        Assert.Null(AppointmentService.OpeningHours(new DateOnly(2026, 12, 6)));

    [Fact]
    public void TryCreateAppointment_ValidatesDateAndTimeFormat()
    {
        Assert.True(AppointmentService.TryCreate("2026-12-05", "10:30", 30, out _));
        Assert.False(AppointmentService.TryCreate("invalid", "10:30", 30, out _));
    }

    [Fact]
    public void PagingNormalize_ClampsOutOfRangeValues() =>
        Assert.Equal((1, 50), Paging.Normalize(-2, 999));

    [Fact]
    public void Result_SetsOkFlagCorrectly()
    {
        Assert.True(Result<int>.Success(10).Ok);
        Assert.False(Result<int>.Failure("NotFound").Ok);
    }
}
