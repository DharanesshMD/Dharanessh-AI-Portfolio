export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

interface BucketEntry {
  burstTimestamps: number[];
  hourlyTimestamps: number[];
  lastSeen: number;
}

const BURST_WINDOW_MS = 60_000;
const BURST_LIMIT = 15;
const HOURLY_WINDOW_MS = 3_600_000;
const HOURLY_LIMIT = 80;
const MAX_TRACKED_IPS = 2_000;

const buckets = new Map<string, BucketEntry>();

function pruneBuckets(now: number): void {
  if (buckets.size < MAX_TRACKED_IPS) return;
  for (const [key, entry] of buckets.entries()) {
    if (now - entry.lastSeen > HOURLY_WINDOW_MS) {
      buckets.delete(key);
    }
  }
  // If still above cap, evict oldest entries
  while (buckets.size >= MAX_TRACKED_IPS) {
    const oldestKey = buckets.keys().next().value;
    if (!oldestKey) break;
    buckets.delete(oldestKey);
  }
}

/**
 * Extracts a normalized client identifier from incoming proxy headers.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

/**
 * Enforces per-IP burst (15/min) and sustained (80/hr) rate limits.
 */
export function checkRateLimit(clientId: string, now = Date.now()): RateLimitResult {
  pruneBuckets(now);

  const existing = buckets.get(clientId) ?? {
    burstTimestamps: [],
    hourlyTimestamps: [],
    lastSeen: now,
  };

  existing.burstTimestamps = existing.burstTimestamps.filter(
    (ts) => now - ts < BURST_WINDOW_MS
  );
  existing.hourlyTimestamps = existing.hourlyTimestamps.filter(
    (ts) => now - ts < HOURLY_WINDOW_MS
  );

  if (existing.burstTimestamps.length >= BURST_LIMIT) {
    const oldest = existing.burstTimestamps[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((BURST_WINDOW_MS - (now - oldest)) / 1000)
    );
    existing.lastSeen = now;
    buckets.set(clientId, existing);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  if (existing.hourlyTimestamps.length >= HOURLY_LIMIT) {
    const oldest = existing.hourlyTimestamps[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((HOURLY_WINDOW_MS - (now - oldest)) / 1000)
    );
    existing.lastSeen = now;
    buckets.set(clientId, existing);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  existing.burstTimestamps.push(now);
  existing.hourlyTimestamps.push(now);
  existing.lastSeen = now;
  buckets.set(clientId, existing);

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.min(
      BURST_LIMIT - existing.burstTimestamps.length,
      HOURLY_LIMIT - existing.hourlyTimestamps.length
    ),
  };
}
