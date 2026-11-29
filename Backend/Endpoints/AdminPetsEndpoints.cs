using Microsoft.AspNetCore.Http.Features;

public static class AdminPetsEndpoints
{
    public static IEndpointRouteBuilder MapAdminPetsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/admin/pets")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));

        group.MapGet("/", async (string? q, int? page, int? pageSize, AdminPetService service) =>
            Results.Ok(await service.GetPets(q, page, pageSize)));

        group.MapPost("/", async (SavePetDto dto, AdminPetService service) =>
        {
            var result = await service.CreatePet(dto);
            return result.Ok
                ? Results.Created($"/api/pets/{result.Value!.Id}", result.Value)
                : Results.BadRequest(result.Error);
        });

        group.MapPut("/{id:int}", async (int id, SavePetDto dto, AdminPetService service) =>
            (await service.UpdatePet(id, dto)).ToResponse());

        group.MapDelete("/{id:int}", async (int id, AdminPetService service) =>
            (await service.DeletePet(id)).ToEmptyResponse());

        group.MapPost("/media", async (HttpContext ctx, PetMediaStorageService storage) =>
        {
            if (!ctx.Request.HasFormContentType)
                return Results.BadRequest("BadMediaFormat");

            IFormCollection form;
            try
            {
                form = await ctx.Request.ReadFormAsync(
                    new FormOptions { MultipartBodyLengthLimit = PetMediaStorageService.MaxFileSize },
                    ctx.RequestAborted);
            }
            catch (Exception ex) when (ex is InvalidDataException or BadHttpRequestException)
            {
                return Results.BadRequest("BadMediaSize");
            }

            var file = form.Files.GetFile("file");
            if (file is null)
                return Results.BadRequest("BadMediaFormat");

            return (await storage.Upload(file)).ToResponse();
        });

        app.MapGet("/api/media/{fileName}", (string fileName, PetMediaStorageService storage) =>
        {
            var result = storage.Get(fileName);
            return result.Ok
                ? Results.File(result.Value.Path, result.Value.ContentType, enableRangeProcessing: true)
                : Results.NotFound();
        });

        return app;
    }
}
