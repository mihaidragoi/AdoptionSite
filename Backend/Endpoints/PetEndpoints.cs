public static class PetEndpoints
{
    public static IEndpointRouteBuilder MapPetEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/pets");

        group.MapGet("/", async (PetService service) =>
            Results.Ok(await service.GetRecentPets()));

        group.MapGet("/all", async ([AsParameters] PetSearchQuery query, PetService service) =>
            Results.Ok(await service.Search(query)));

        group.MapGet("/suggest", async (string? q, PetService service) =>
            Results.Ok(await service.Suggest(q)));

        group.MapGet("/{petId:int}", async (int petId, PetService service) =>
        {
            var pet = await service.GetPetDetails(petId);
            return pet is null ? Results.NotFound("PetNotFound") : Results.Ok(pet);
        });

        return app;
    }
}
