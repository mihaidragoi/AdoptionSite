public static class AdminPetsEndpoints
{
    public static IEndpointRouteBuilder MapAdminPetsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/pets").RequireAuthorization(policy => policy.RequireRole("Admin"));

        group.MapGet("/", async (AdminPetService adminPetService) =>
        {
            var result = await adminPetService.GetAllPets();
            return result.Ok
                ? Results.Ok(result.Value)
                : Results.BadRequest(result.Error);
        });

        group.MapPost("/", async (SavePetDto dto, AdminPetService adminPetService) =>
        {
            var result = await adminPetService.CreatePet(dto);
            return result.Ok
                ? Results.Created($"/api/pets/{result.Value!.Id}", result.Value)
                : Results.BadRequest(result.Error);
        });

        group.MapPut("/{id:int}", async (int id, SavePetDto dto, AdminPetService adminPetService) =>
        {
            var result = await adminPetService.UpdatePet(id, dto);
            return result.Ok
                ? Results.Ok(result.Value)
                : Results.BadRequest(result.Error);
        });

        group.MapDelete("/{id:int}", async (int id, AdminPetService adminPetService) =>
        {
            var result = await adminPetService.DeletePet(id);
            return result.Ok
                ? Results.Ok()
                : Results.BadRequest(result.Error);
        });

        return app;
    }
}
