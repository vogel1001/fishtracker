using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace FishingTracker.Api.Tests;

public sealed class ValidationTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public ValidationTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
    }

    // ── Auth ────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Register_with_empty_email_returns_bad_request()
    {
        using var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/register", new { email = "", password = "P@ssw0rd!" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_with_empty_password_returns_bad_request()
    {
        using var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/register", new { email = "angler@example.com", password = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_duplicate_email_returns_conflict()
    {
        using var client = _factory.CreateClient();
        var body = new { email = $"dup-{Guid.NewGuid():N}@example.com", password = "P@ssw0rd!" };

        var first = await client.PostAsJsonAsync("/api/auth/register", body);
        first.EnsureSuccessStatusCode();

        var second = await client.PostAsJsonAsync("/api/auth/register", body);

        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    [Fact]
    public async Task Login_with_wrong_password_returns_unauthorized()
    {
        using var client = _factory.CreateClient();
        var email = $"login-{Guid.NewGuid():N}@example.com";
        var register = await client.PostAsJsonAsync("/api/auth/register", new { email, password = "correct" });
        register.EnsureSuccessStatusCode();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "wrong" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Login_with_unknown_email_returns_unauthorized()
    {
        using var client = _factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = "nobody@example.com", password = "P@ssw0rd!" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    // ── Trips ────────────────────────────────────────────────────────────────

    [Fact]
    public async Task Create_trip_with_empty_location_returns_bad_request()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var response = await client.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "",
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_trip_with_empty_location_returns_bad_request()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var create = await client.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Original Spot",
            notes = (string?)null
        });
        create.EnsureSuccessStatusCode();
        var created = await create.Content.ReadFromJsonAsync<TripIdDto>()
            ?? throw new InvalidOperationException("Trip response missing.");

        var response = await client.PutAsJsonAsync($"/api/trips/{created.Id}", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "   ",
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_trip_that_does_not_exist_returns_not_found()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var response = await client.PutAsJsonAsync($"/api/trips/{Guid.NewGuid()}", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Somewhere",
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_trip_that_does_not_exist_returns_not_found()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var response = await client.DeleteAsync($"/api/trips/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ── Catches ──────────────────────────────────────────────────────────────

    [Fact]
    public async Task Create_catch_with_empty_species_returns_bad_request()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var trip = await CreateTripAsync(client);

        var response = await client.PostAsJsonAsync($"/api/trips/{trip.Id}/catches", new
        {
            species = "",
            length = 20m,
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_catch_on_nonexistent_trip_returns_not_found()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var response = await client.PostAsJsonAsync($"/api/trips/{Guid.NewGuid()}/catches", new
        {
            species = "Snook",
            length = 24m,
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Update_catch_with_empty_species_returns_bad_request()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var trip = await CreateTripAsync(client);
        var tripCatch = await CreateCatchAsync(client, trip.Id);

        var response = await client.PutAsJsonAsync($"/api/trips/{trip.Id}/catches/{tripCatch.Id}", new
        {
            species = "   ",
            length = (decimal?)null,
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Update_catch_on_nonexistent_trip_returns_not_found()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var response = await client.PutAsJsonAsync($"/api/trips/{Guid.NewGuid()}/catches/{Guid.NewGuid()}", new
        {
            species = "Snook",
            length = (decimal?)null,
            notes = (string?)null
        });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Delete_catch_on_nonexistent_trip_returns_not_found()
    {
        using var client = await _factory.CreateAuthenticatedClientAsync();

        var trip = await CreateTripAsync(client);

        var response = await client.DeleteAsync($"/api/trips/{trip.Id}/catches/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private static async Task<TripIdDto> CreateTripAsync(HttpClient client)
    {
        var response = await client.PostAsJsonAsync("/api/trips", new
        {
            tripDateUtc = DateTime.UtcNow.Date,
            locationName = "Test Spot",
            notes = (string?)null
        });
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<TripIdDto>()
            ?? throw new InvalidOperationException("Trip response missing.");
    }

    private static async Task<CatchIdDto> CreateCatchAsync(HttpClient client, Guid tripId)
    {
        var response = await client.PostAsJsonAsync($"/api/trips/{tripId}/catches", new
        {
            species = "Snook",
            length = 22m,
            notes = (string?)null
        });
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<CatchIdDto>()
            ?? throw new InvalidOperationException("Catch response missing.");
    }

    private sealed record TripIdDto(Guid Id);
    private sealed record CatchIdDto(Guid Id);
}
