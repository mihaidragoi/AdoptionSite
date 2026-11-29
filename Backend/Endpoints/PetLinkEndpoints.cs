using System.Security.Claims;

public static class PetLinkEndpoints
{
    public static IEndpointRouteBuilder MapPetLinkEndpoints<T>(this IEndpointRouteBuilder app, string route)
        where T : UserPetLink, new()
    {
        var group = app.MapGroup(route).RequireAuthorization();

        group.MapGet("/", async (ClaimsPrincipal user, UserPetLinkService<T> service) =>
            Results.Ok(await service.GetPets(user.UserId())));

        group.MapGet("/ids", async (ClaimsPrincipal user, UserPetLinkService<T> service) =>
            Results.Ok(await service.GetPetIds(user.UserId())));

        group.MapPost("/{petId:int}", async (ClaimsPrincipal user, int petId, UserPetLinkService<T> service) =>
            (await service.Add(user.UserId(), petId)).ToEmptyResponse());

        group.MapDelete("/{petId:int}", async (ClaimsPrincipal user, int petId, UserPetLinkService<T> service) =>
            (await service.Remove(user.UserId(), petId)).ToEmptyResponse());

        return app;
    }
}
