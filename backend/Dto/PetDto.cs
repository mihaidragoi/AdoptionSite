public record PetDto(
    int Id,
    string Name,
    DateOnly? BirthDate,
    string Description,
    string? ImageUrl,
    decimal Price,
    string Type,
    string? Breed,
    string Sex,
    string Size,
    DateOnly ShelterDate
);

public record PetMediaAdminDto(
    int Id,
    string Url,
    string Type,
    bool IsCover,
    int SortOrder
);

public record PetAdminDto(
    int Id,
    string Name,
    string Type,
    string? Breed,
    string Sex,
    string Size,
    DateOnly? BirthDate,
    DateOnly ShelterDate,
    DateOnly? AdoptedDate,
    string Description,
    string IsNeutered,
    string IsVaccinated,
    bool IsAdopted,
    decimal Price,
    List<PetMediaAdminDto> Media
);

public record PetMediaUser(
    string Url,
    string Type,
    bool IsCover
);

public record PetDetailsUser(
    int Id,
    string Name,
    string Type,
    string? Breed,
    string Sex,
    string Size,
    DateOnly? BirthDate,
    DateOnly ShelterDate,
    string Description,
    string IsNeutered,
    string IsVaccinated,
    decimal Price,
    bool IsAdopted,
    List<PetMediaUser> Media
);

public record SavePetMediaDto(
    string Url,
    string Type,
    bool IsCover
);

public record SavePetDto(
    string Name,
    string Type,
    string? Breed,
    string Sex,
    string Size,
    DateOnly? BirthDate,
    DateOnly ShelterDate,
    DateOnly? AdoptedDate,
    string Description,
    string IsNeutered,
    string IsVaccinated,
    decimal Price,
    List<SavePetMediaDto> Media
);

public record UploadedMediaDto(string Url, string Type);

public record PetSuggestionDto(
    int Id,
    string Name,
    string? Breed,
    string Type,
    string? ImageUrl,
    decimal Price
);

public record PetSearchQuery(
    string? Q,
    string? Types,
    string? Sexes,
    string? Sizes,
    string? Ages,
    decimal? MinPrice,
    decimal? MaxPrice,
    string? Sort,
    int? Page,
    int? PageSize
);

public record PetSearchResult(
    List<PetDto> Items,
    int Page,
    int PageSize,
    int TotalCount,
    Dictionary<string, int> Counts
);
