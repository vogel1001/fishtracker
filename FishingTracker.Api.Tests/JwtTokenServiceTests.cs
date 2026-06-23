using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using FishingTracker.Api.Models;
using FishingTracker.Api.Security;
using Microsoft.Extensions.Options;
using Xunit;

namespace FishingTracker.Api.Tests;

public sealed class JwtTokenServiceTests
{
    [Fact]
    public void CreateToken_returns_token_with_expected_claims_and_expiration()
    {
        var options = Options.Create(new JwtOptions
        {
            Issuer = "FishingTracker.Api.Tests",
            Audience = "FishingTracker.App.Tests",
            SigningKey = "TEST_ONLY_CHANGE_ME_TO_A_LONG_RANDOM_SECRET_32_PLUS",
            ExpirationMinutes = 30
        });

        var service = new JwtTokenService(options);
        var user = new User
        {
            Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
            Email = "angler@example.com"
        };

        var (token, expiresAtUtc) = service.CreateToken(user);

        Assert.False(string.IsNullOrWhiteSpace(token));
        Assert.True(expiresAtUtc > DateTime.UtcNow);

        var jwt = new JwtSecurityTokenHandler().ReadJwtToken(token);
        Assert.Equal("FishingTracker.Api.Tests", jwt.Issuer);
        Assert.Contains(jwt.Claims, claim => claim.Type == ClaimTypes.NameIdentifier && claim.Value == user.Id.ToString());
        Assert.Contains(jwt.Claims, claim => claim.Type == JwtRegisteredClaimNames.Email && claim.Value == user.Email);
    }
}
