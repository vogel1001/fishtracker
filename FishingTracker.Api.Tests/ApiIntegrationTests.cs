using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace FishingTracker.Api.Tests;

public sealed class ApiIntegrationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public ApiIntegrationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Anonymous_request_to_trips_is_rejected()
    {
        using var client = _factory.CreateClient();

        var response = await client.GetAsync("/api/trips");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Authenticated_user_can_create_trip_with_single_catch()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var createTripResponse = await client.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Harbor Park",
            notes = "First phase test"
        });

        createTripResponse.EnsureSuccessStatusCode();

        var createdTrip = await createTripResponse.Content.ReadFromJsonAsync<TripResponseDto>()
            ?? throw new InvalidOperationException("Trip response missing.");

        var addCatchResponse = await client.PostAsJsonAsync($"/api/trips/{createdTrip.Id}/catches", new
        {
            species = "Snook",
            length = 24.5m,
            notes = "Caught on the incoming tide"
        });

        addCatchResponse.EnsureSuccessStatusCode();

        var tripResponse = await client.GetAsync($"/api/trips/{createdTrip.Id}");
        tripResponse.EnsureSuccessStatusCode();

        var fetchedTrip = await tripResponse.Content.ReadFromJsonAsync<TripResponseDto>()
            ?? throw new InvalidOperationException("Fetched trip response missing.");

        Assert.Equal("Harbor Park", fetchedTrip.LocationName);
        var singleCatch = Assert.Single(fetchedTrip.Catches);
        Assert.Equal("Snook", singleCatch.Species);

        var listResponse = await client.GetAsync("/api/trips");
        listResponse.EnsureSuccessStatusCode();

        var trips = await listResponse.Content.ReadFromJsonAsync<List<TripResponseDto>>()
            ?? throw new InvalidOperationException("Trips response missing.");

        Assert.Single(trips);
    }

    [Fact]
    public async Task Authenticated_user_can_create_trip_with_multiple_catches()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var createTripResponse = await client.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Pass-A-Grille Jetty",
            notes = "Very hot day"
        });

        createTripResponse.EnsureSuccessStatusCode();

        var createdTrip = await createTripResponse.Content.ReadFromJsonAsync<TripResponseDto>()
            ?? throw new InvalidOperationException("Trip response missing.");

        var addCatchResponse1 = await client.PostAsJsonAsync($"/api/trips/{createdTrip.Id}/catches", new
        {
            species = "Redfish",
            length = 19m,
            notes = "Caught using crab"
        });

        addCatchResponse1.EnsureSuccessStatusCode();

        var addCatchResponse2 = await client.PostAsJsonAsync($"/api/trips/{createdTrip.Id}/catches", new
        {
            species = "Flounder",
            length = 14m,
            notes = "Caught using NLBN"
        });
        addCatchResponse2.EnsureSuccessStatusCode();

        var tripResponse = await client.GetAsync($"/api/trips/{createdTrip.Id}");
        tripResponse.EnsureSuccessStatusCode();

        var fetchedTrip = await tripResponse.Content.ReadFromJsonAsync<TripResponseDto>()
            ?? throw new InvalidOperationException("Fetched trip response missing.");

        Assert.Equal("Pass-A-Grille Jetty", fetchedTrip.LocationName);
        Assert.Equal("Very hot day", fetchedTrip.Notes);
        Assert.Equal(2, fetchedTrip.Catches.Count);

        var listResponse = await client.GetAsync("/api/trips");
        listResponse.EnsureSuccessStatusCode();

        var trips = await listResponse.Content.ReadFromJsonAsync<List<TripResponseDto>>()
            ?? throw new InvalidOperationException("Trips response missing.");

        Assert.Single(trips);

    }

    [Fact]
    public async Task Trip_isolated_by_user()
    {
        using var firstClient = await _factory.CreateAuthenticatedClientAsync();
        var createTripResponse = await firstClient.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Secret Spot",
            notes = "Private"
        });

        createTripResponse.EnsureSuccessStatusCode();
        var createdTrip = await createTripResponse.Content.ReadFromJsonAsync<TripResponseDto>()
            ?? throw new InvalidOperationException("Trip response missing.");

        using var secondClient = _factory.CreateClient();
        var secondRegister = await secondClient.PostAsJsonAsync("/api/auth/register", new
        {
            email = "other@example.com",
            password = "P@ssw0rd!"
        });
        secondRegister.EnsureSuccessStatusCode();
        var secondAuth = await secondRegister.Content.ReadFromJsonAsync<AuthResponseDto>()
            ?? throw new InvalidOperationException("Auth response missing.");
        secondClient.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", secondAuth.Token);

        var getTripResponse = await secondClient.GetAsync($"/api/trips/{createdTrip.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getTripResponse.StatusCode);
    }

    private sealed record TripResponseDto(
        Guid Id,
        DateTime TripDateUtc,
        string LocationName,
        string? Notes,
        DateTime CreatedDateUtc,
        IReadOnlyCollection<CatchResponseDto> Catches);

    private sealed record CatchResponseDto(
        Guid Id,
        string Species,
        decimal? Length,
        string? Notes,
        DateTime CreatedDateUtc);

    private sealed record AuthResponseDto(string Token, DateTime ExpiresAtUtc);
}
