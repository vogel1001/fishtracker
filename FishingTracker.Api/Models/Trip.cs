namespace FishingTracker.Api.Models;

public class Trip
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime TripDateUtc { get; set; }
    public string LocationName { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public DateTime CreatedDateUtc { get; set; } = DateTime.UtcNow;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public List<TripCatch> Catches { get; set; } = [];
}
