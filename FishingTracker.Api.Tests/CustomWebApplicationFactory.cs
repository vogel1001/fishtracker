using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace FishingTracker.Api.Tests;

public sealed class CustomWebApplicationFactory : WebApplicationFactory<Program>
{
    private readonly string _databasePath = Path.Combine(Path.GetTempPath(), $"fishingtracker-tests-{Guid.NewGuid():N}.db");
    private readonly Dictionary<string, string?> _previousEnvironmentValues = new();

    public CustomWebApplicationFactory()
    {
        SetEnvironmentVariable("ConnectionStrings__Postgres", $"Data Source={_databasePath}");
        SetEnvironmentVariable("Jwt__Issuer", "FishingTracker.Api.Tests");
        SetEnvironmentVariable("Jwt__Audience", "FishingTracker.App.Tests");
        SetEnvironmentVariable("Jwt__SigningKey", "TEST_ONLY_CHANGE_ME_TO_A_LONG_RANDOM_SECRET_32_PLUS");
        SetEnvironmentVariable("Jwt__ExpirationMinutes", "60");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
    }

    public async Task<HttpClient> CreateAuthenticatedClientAsync(string? email = null)
    {
        var client = CreateClient();
        var userEmail = email ?? $"angler-{Guid.NewGuid():N}@example.com";
        var payload = JsonSerializer.Serialize(new { email = userEmail, password = "P@ssw0rd!" });
        var response = await client.PostAsync("/api/auth/register", new StringContent(payload, Encoding.UTF8, "application/json"));
        response.EnsureSuccessStatusCode();

        var auth = await response.Content.ReadFromJsonAsync<AuthResponseDto>()
            ?? throw new InvalidOperationException("Auth response missing.");

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.Token);
        return client;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);

        RestoreEnvironmentVariable("ConnectionStrings__Postgres");
        RestoreEnvironmentVariable("Jwt__Issuer");
        RestoreEnvironmentVariable("Jwt__Audience");
        RestoreEnvironmentVariable("Jwt__SigningKey");
        RestoreEnvironmentVariable("Jwt__ExpirationMinutes");
    }

    private void SetEnvironmentVariable(string name, string? value)
    {
        _previousEnvironmentValues[name] = Environment.GetEnvironmentVariable(name);
        Environment.SetEnvironmentVariable(name, value);
    }

    private void RestoreEnvironmentVariable(string name)
    {
        if (_previousEnvironmentValues.TryGetValue(name, out var previousValue))
        {
            Environment.SetEnvironmentVariable(name, previousValue);
        }
    }

    private sealed record AuthResponseDto(string Token, DateTime ExpiresAtUtc);
}
