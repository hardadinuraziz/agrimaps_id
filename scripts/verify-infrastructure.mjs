import { spawnSync } from 'node:child_process';

function runDocker(args, { capture = false } = {}) {
  const result = spawnSync('docker', args, {
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error('Docker CLI was not found on PATH. Install Docker Desktop (or OrbStack) and start the daemon.');
    }
    throw result.error;
  }

  return result;
}

async function fetchWithRetry(url, retries = 5, delayMs = 2000) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (response.ok) {
        return (await response.text()).trim();
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError ?? new Error(`Failed to reach ${url}`);
}

async function main() {
  const psResult = runDocker(['compose', 'ps', '--status', 'running']);
  if (psResult.status !== 0) {
    throw new Error('Docker Compose services are not running. Start them with: docker compose up -d postgres pgadmin redis');
  }

  const pgResult = runDocker([
    'compose',
    'exec',
    '-T',
    'postgres',
    'psql',
    '-v',
    'ON_ERROR_STOP=1',
    '-U',
    process.env.POSTGRES_USER || 'agrimap_admin',
    '-d',
    process.env.POSTGRES_DB || 'agrimap_ai',
    '-c',
    'CREATE EXTENSION IF NOT EXISTS postgis;',
    '-c',
    'SELECT version();',
    '-c',
    'SELECT PostGIS_Full_Version();',
    '-c',
    "SELECT extname FROM pg_extension WHERE extname = 'postgis';",
  ]);
  if (pgResult.status !== 0) {
    throw new Error('PostgreSQL/PostGIS verification failed.');
  }

  const pgAdminTcp = runDocker([
    'compose',
    'exec',
    '-T',
    'pgadmin',
    'python',
    '-c',
    "import socket; socket.create_connection(('postgres', 5432), timeout=5).close()",
  ]);
  if (pgAdminTcp.status !== 0) {
    throw new Error("pgAdmin cannot reach PostgreSQL at the Docker service hostname 'postgres'.");
  }

  const redisResult = runDocker(
    ['compose', 'exec', '-T', 'redis', 'sh', '-c', 'redis-cli --no-auth-warning -a "$REDIS_PASSWORD" ping'],
    { capture: true },
  );
  if (redisResult.status !== 0 || redisResult.stdout.trim() !== 'PONG') {
    throw new Error('Redis authentication and health verification failed.');
  }

  const portResult = runDocker(['compose', 'port', 'pgadmin', '80'], { capture: true });
  const portMatch = portResult.stdout.trim().match(/^127\.0\.0\.1:(\d+)$/);
  if (portResult.status !== 0 || !portMatch) {
    throw new Error('pgAdmin is not published on a loopback host port.');
  }

  const pingBody = await fetchWithRetry(`http://127.0.0.1:${portMatch[1]}/misc/ping`);
  if (pingBody !== 'PING') {
    throw new Error('pgAdmin health endpoint did not return HTTP 200 with PING.');
  }

  console.log('Infrastructure verification passed: PostgreSQL, PostGIS, Redis, pgAdmin, and container networking are reachable.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
