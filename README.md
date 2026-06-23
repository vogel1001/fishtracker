# Fishing Tracker

This repository now includes a Phase 1-3 ready backend foundation:

- ASP.NET Core Web API (.NET 9)
- PostgreSQL persistence with EF Core
- JWT authentication (register/login)
- Protected trip CRUD endpoints
- Catch tracking endpoints per trip
- Docker Compose for API + PostgreSQL
- GitHub Actions CI for restore/build

## Current API Endpoints

### Health
- `GET /api/health`

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### Trips (JWT required)
- `GET /api/trips`
- `GET /api/trips/{id}`
- `POST /api/trips`
- `PUT /api/trips/{id}`
- `DELETE /api/trips/{id}`

### Catches (JWT required)
- `POST /api/trips/{tripId}/catches`
- `PUT /api/trips/{tripId}/catches/{catchId}`
- `DELETE /api/trips/{tripId}/catches/{catchId}`

## Run Locally with Docker

From repository root:

```bash
docker compose up --build
```

API: `http://localhost:8080`

## Run Locally without Docker

1. Start PostgreSQL locally.
2. Update connection string and JWT settings in `FishingTracker.Api/appsettings.Development.json`.
3. Run API:

```bash
cd FishingTracker.Api
dotnet run
```

## Recommended Build Path (Your Strategy)

### Stop and deploy after Phase 3

That is the right strategy for interviews and momentum. At that point you already demonstrate:

- Full-stack architecture
- Authentication/authorization
- Relational data modeling
- CRUD and nested resources
- Deployment and CI basics

## Practical Next Steps

1. Build the Next.js frontend for Phase 1-3 flows:
   - Login/Register
   - Dashboard trips list
   - New/Edit trip forms
   - Trip details with catches list and add/edit/delete catch
2. Add backend unit tests:
   - Auth service tests
   - Trip ownership authorization tests
   - Catch validation tests
3. Deploy:
   - API to Azure App Service or Container Apps
   - PostgreSQL to Azure Database for PostgreSQL
   - Frontend to Vercel or Azure Static Web Apps

After deployment, continue with Phase 4+ incrementally (maps, photos, environmental data, analytics, AI).
