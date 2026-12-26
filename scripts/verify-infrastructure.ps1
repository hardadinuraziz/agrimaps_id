$ErrorActionPreference = "Stop"

docker compose ps --status running
if ($LASTEXITCODE -ne 0) {
    throw "Docker Compose services are not running. Start them with: docker compose up -d"
}

docker compose exec -T postgres psql `
    -v ON_ERROR_STOP=1 `
    -U agrimap_admin `
    -d agrimap_ai `
    -c "CREATE EXTENSION IF NOT EXISTS postgis;" `
    -c "SELECT version();" `
    -c "SELECT PostGIS_Full_Version();" `
    -c "SELECT extname FROM pg_extension WHERE extname = 'postgis';"
if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL/PostGIS verification failed."
}

docker compose exec -T pgadmin python -c "import socket; socket.create_connection(('postgres', 5432), timeout=5).close()"
if ($LASTEXITCODE -ne 0) {
    throw "pgAdmin cannot reach PostgreSQL at the Docker service hostname 'postgres'."
}

$redisResponse = docker compose exec -T redis sh -c 'redis-cli --no-auth-warning -a "$REDIS_PASSWORD" ping'
if ($LASTEXITCODE -ne 0 -or $redisResponse.Trim() -ne "PONG") {
    throw "Redis authentication and health verification failed."
}

$pgAdminAddress = docker compose port pgadmin 80
if ($LASTEXITCODE -ne 0 -or $pgAdminAddress -notmatch "127\.0\.0\.1:(\d+)$") {
    throw "pgAdmin is not published on a loopback host port."
}

$pgAdminResponse = & curl.exe --fail --silent --show-error --max-time 10 --retry 5 --retry-connrefused --retry-delay 2 "http://127.0.0.1:$($Matches[1])/misc/ping"
if ($LASTEXITCODE -ne 0 -or $pgAdminResponse.Trim() -ne "PING") {
    throw "pgAdmin health endpoint did not return HTTP 200 with PING."
}

Write-Host "Infrastructure verification passed: PostgreSQL, PostGIS, pgAdmin, and container networking are reachable."
