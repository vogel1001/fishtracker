using System.Security.Claims;
using System.Text;
using FishingTracker.Api.Contracts;
using FishingTracker.Api.Data;
using FishingTracker.Api.Models;
using FishingTracker.Api.Security;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? ["http://localhost:3000"];

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var connectionString = builder.Configuration.GetConnectionString("Postgres")
    ?? throw new InvalidOperationException("Postgres connection string is missing.");

builder.Services.AddDbContext<FishingTrackerDbContext>(options =>
{
    if (connectionString.StartsWith("Data Source=", StringComparison.OrdinalIgnoreCase) ||
        connectionString.StartsWith("DataSource=", StringComparison.OrdinalIgnoreCase))
    {
        options.UseSqlite(connectionString);
        return;
    }

    options.UseNpgsql(connectionString);
});

builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
builder.Services.AddScoped<IJwtTokenService, JwtTokenService>();

var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
    ?? throw new InvalidOperationException("Jwt configuration is missing.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidAudience = jwtOptions.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey))
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<FishingTrackerDbContext>();
    await dbContext.Database.EnsureCreatedAsync();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", utc = DateTime.UtcNow }));

app.MapPost("/api/auth/register", async (
    RegisterRequest request,
    FishingTrackerDbContext dbContext,
    IJwtTokenService tokenService) =>
{
    var normalizedEmail = request.Email.Trim().ToLowerInvariant();
    if (string.IsNullOrWhiteSpace(normalizedEmail) || string.IsNullOrWhiteSpace(request.Password))
    {
        return Results.BadRequest("Email and password are required.");
    }

    var exists = await dbContext.Users.AnyAsync(x => x.Email == normalizedEmail);
    if (exists)
    {
        return Results.Conflict("Email is already registered.");
    }

    var user = new User
    {
        Email = normalizedEmail,
        PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
    };

    dbContext.Users.Add(user);
    await dbContext.SaveChangesAsync();

    var (token, expiresAtUtc) = tokenService.CreateToken(user);
    return Results.Ok(new AuthResponse(token, expiresAtUtc));
});

app.MapPost("/api/auth/login", async (
    LoginRequest request,
    FishingTrackerDbContext dbContext,
    IJwtTokenService tokenService) =>
{
    var normalizedEmail = request.Email.Trim().ToLowerInvariant();
    var user = await dbContext.Users.SingleOrDefaultAsync(x => x.Email == normalizedEmail);
    if (user is null)
    {
        return Results.Unauthorized();
    }

    if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
    {
        return Results.Unauthorized();
    }

    var (token, expiresAtUtc) = tokenService.CreateToken(user);
    return Results.Ok(new AuthResponse(token, expiresAtUtc));
});

var tripsGroup = app.MapGroup("/api/trips").RequireAuthorization();

tripsGroup.MapGet("/", async (FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();

    var trips = await dbContext.Trips
        .Include(x => x.Catches)
        .Where(x => x.UserId == userId)
        .OrderByDescending(x => x.TripDateUtc)
        .Select(x => x.ToResponse())
        .ToListAsync();

    return Results.Ok(trips);
});

tripsGroup.MapGet("/{id:guid}", async (Guid id, FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();

    var trip = await dbContext.Trips
        .Include(x => x.Catches)
        .Where(x => x.UserId == userId && x.Id == id)
        .Select(x => x.ToResponse())
        .SingleOrDefaultAsync();

    return trip is null ? Results.NotFound() : Results.Ok(trip);
});

tripsGroup.MapPost("/", async (CreateTripRequest request, FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    if (string.IsNullOrWhiteSpace(request.LocationName))
    {
        return Results.BadRequest("Location name is required.");
    }

    var trip = new Trip
    {
        UserId = userId,
        TripDateUtc = request.TripDateUtc,
        LocationName = request.LocationName.Trim(),
        Notes = request.Notes?.Trim()
    };

    dbContext.Trips.Add(trip);
    await dbContext.SaveChangesAsync();

    return Results.Created($"/api/trips/{trip.Id}", trip.ToResponse());
});

tripsGroup.MapPut("/{id:guid}", async (Guid id, UpdateTripRequest request, FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    if (string.IsNullOrWhiteSpace(request.LocationName))
    {
        return Results.BadRequest("Location name is required.");
    }

    var trip = await dbContext.Trips.SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId);
    if (trip is null)
    {
        return Results.NotFound();
    }

    trip.TripDateUtc = request.TripDateUtc;
    trip.LocationName = request.LocationName.Trim();
    trip.Notes = request.Notes?.Trim();

    await dbContext.SaveChangesAsync();
    return Results.Ok(trip.ToResponse());
});

tripsGroup.MapDelete("/{id:guid}", async (Guid id, FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    var trip = await dbContext.Trips.SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId);
    if (trip is null)
    {
        return Results.NotFound();
    }

    dbContext.Trips.Remove(trip);
    await dbContext.SaveChangesAsync();
    return Results.NoContent();
});

tripsGroup.MapPost("/{tripId:guid}/catches", async (Guid tripId, CreateCatchRequest request, FishingTrackerDbContext dbContext, ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    var trip = await dbContext.Trips.SingleOrDefaultAsync(x => x.Id == tripId && x.UserId == userId);
    if (trip is null)
    {
        return Results.NotFound("Trip not found.");
    }

    if (string.IsNullOrWhiteSpace(request.Species))
    {
        return Results.BadRequest("Species is required");
    }

    var newCatch = new TripCatch
    {
        TripId = tripId,
        Species = request.Species.Trim(),
        Length = request.Length,
        Notes = request.Notes?.Trim()
    };

    dbContext.Catches.Add(newCatch);
    await dbContext.SaveChangesAsync();

    return Results.Created($"/api/trips/{tripId}/catches/{newCatch.Id}", newCatch.ToResponse());
});

tripsGroup.MapPut("/{tripId:guid}/catches/{catchId:guid}", async (
    Guid tripId,
    Guid catchId,
    UpdateCatchRequest request,
    FishingTrackerDbContext dbContext,
    ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    var existingCatch = await dbContext.Catches
        .Include(x => x.Trip)
        .SingleOrDefaultAsync(x => x.Id == catchId && x.TripId == tripId && x.Trip.UserId == userId);

    if (existingCatch is null)
    {
        return Results.NotFound();
    }

    if (string.IsNullOrWhiteSpace(request.Species))
    {
        return Results.BadRequest("Species is required");
    }

    existingCatch.Species = request.Species.Trim();
    existingCatch.Length = request.Length;
    existingCatch.Notes = request.Notes?.Trim();

    await dbContext.SaveChangesAsync();
    return Results.Ok(existingCatch.ToResponse());
});

tripsGroup.MapDelete("/{tripId:guid}/catches/{catchId:guid}", async (
    Guid tripId,
    Guid catchId,
    FishingTrackerDbContext dbContext,
    ClaimsPrincipal user) =>
{
    var userId = user.GetRequiredUserId();
    var existingCatch = await dbContext.Catches
        .Include(x => x.Trip)
        .SingleOrDefaultAsync(x => x.Id == catchId && x.TripId == tripId && x.Trip.UserId == userId);

    if (existingCatch is null)
    {
        return Results.NotFound();
    }

    dbContext.Catches.Remove(existingCatch);
    await dbContext.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

public partial class Program { }

static class MappingExtensions
{
    public static Guid GetRequiredUserId(this ClaimsPrincipal user)
    {
        var value = user.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("Missing user id claim.");

        return Guid.Parse(value);
    }

    public static TripResponse ToResponse(this Trip trip) =>
        new(
            trip.Id,
            trip.TripDateUtc,
            trip.LocationName,
            trip.Notes,
            trip.CreatedDateUtc,
            trip.Catches
                .OrderByDescending(x => x.CreatedDateUtc)
                .Select(x => x.ToResponse())
                .ToList());

    public static CatchResponse ToResponse(this TripCatch tripCatch) =>
        new(
            tripCatch.Id,
            tripCatch.Species,
            tripCatch.Length,
            tripCatch.Notes,
            tripCatch.CreatedDateUtc);
}
