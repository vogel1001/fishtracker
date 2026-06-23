namespace FishingTracker.Api.Contracts;

public sealed record CreateTripRequest(DateTime TripDateUtc, string LocationName, string? Notes);
public sealed record UpdateTripRequest(DateTime TripDateUtc, string LocationName, string? Notes);

public sealed record CreateCatchRequest(string Species, decimal? Length, string? Notes);
public sealed record UpdateCatchRequest(string Species, decimal? Length, string? Notes);

public sealed record CatchResponse(
    Guid Id,
    string Species,
    decimal? Length,
    string? Notes,
    DateTime CreatedDateUtc);

public sealed record TripResponse(
    Guid Id,
    DateTime TripDateUtc,
    string LocationName,
    string? Notes,
    DateTime CreatedDateUtc,
    IReadOnlyCollection<CatchResponse> Catches);
