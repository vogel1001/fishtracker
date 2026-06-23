namespace FishingTracker.Api.Models;

public class TripCatch
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Species { get; set; } = string.Empty;
    public decimal? Length { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedDateUtc { get; set; } = DateTime.UtcNow;

    public Guid TripId { get; set; }
    public Trip Trip { get; set; } = null!;
}
