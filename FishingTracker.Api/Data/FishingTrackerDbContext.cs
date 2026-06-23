using FishingTracker.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace FishingTracker.Api.Data;

public class FishingTrackerDbContext(DbContextOptions<FishingTrackerDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<TripCatch> Catches => Set<TripCatch>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.HasIndex(x => x.Email).IsUnique();
            entity.Property(x => x.Email).HasMaxLength(320).IsRequired();
            entity.Property(x => x.PasswordHash).IsRequired();
            entity.Property(x => x.CreatedDateUtc).IsRequired();
        });

        modelBuilder.Entity<Trip>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.LocationName).HasMaxLength(200).IsRequired();
            entity.Property(x => x.Notes).HasMaxLength(4000);
            entity.Property(x => x.CreatedDateUtc).IsRequired();
            entity.Property(x => x.TripDateUtc).IsRequired();

            entity.HasOne(x => x.User)
                .WithMany(x => x.Trips)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TripCatch>(entity =>
        {
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Species).HasMaxLength(120).IsRequired();
            entity.Property(x => x.Notes).HasMaxLength(2000);
            entity.Property(x => x.CreatedDateUtc).IsRequired();

            entity.HasOne(x => x.Trip)
                .WithMany(x => x.Catches)
                .HasForeignKey(x => x.TripId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
