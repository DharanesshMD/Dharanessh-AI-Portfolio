export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
  limit: number;
  resetEpochSeconds: number;
  reason?: 'concurrent' | 'short_burst' | 'minute_limit' | 'hourly_limit';
}

export interface ConcurrencySlotResult {
  allowed: boolean;
  retryAfterSeconds: number;
  release: () => void;
}

interface BucketEntry {
  shortBurstTimestamps: number[];
  burstTimestamps: number[];
  hourlyTimestamps: number[];
  lastSeen: number;
}

const SHORT_BURST_WINDOW_MS = 10_000;
const SHORT_BURST_LIMIT = 4;
const BURST_WINDOW_MS = 60_000;
const BURST_LIMIT = 15;
const HOURLY_WINDOW_MS = 3_600_000;
const HOURLY_LIMIT = 80;
const CONCURRENCY_LEASE_MS = 35_000;
const MAX_TRACKED_IPS = 2_000;

const buckets = new Map<string, BucketEntry>();
const activeLeases = new Map<string, { token: symbol; expiresAt: number }>();
const bookingBuckets = new Map<string, number[]>();
const BOOKING_WINDOW_MS = 3_600_000;
const BOOKING_LIMIT_PER_HOUR = 3;

/**
 * Strictly limits calendar booking attempts per IP (3/hour) to prevent bot spam.
 */
export function checkBookingRateLimit(
  clientId: string,
  now = Date.now()
): { allowed: boolean; retryAfterSeconds: number } {
  const existing = (bookingBuckets.get(clientId) ?? []).filter(
    (ts) => now - ts < BOOKING_WINDOW_MS
  );

  if (existing.length >= BOOKING_LIMIT_PER_HOUR) {
    const oldest = existing[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((BOOKING_WINDOW_MS - (now - oldest)) / 1000)
    );
    bookingBuckets.set(clientId, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  bookingBuckets.set(clientId, existing);
  return { allowed: true, retryAfterSeconds: 0 };
}

function pruneBuckets(now: number): void {
  if (buckets.size >= MAX_TRACKED_IPS) {
    for (const [key, entry] of buckets.entries()) {
      if (now - entry.lastSeen > HOURLY_WINDOW_MS) {
        buckets.delete(key);
      }
    }
    while (buckets.size >= MAX_TRACKED_IPS) {
      const oldestKey = buckets.keys().next().value;
      if (!oldestKey) break;
      buckets.delete(oldestKey);
    }
  }

  for (const [key, lease] of activeLeases.entries()) {
    if (lease.expiresAt <= now) {
      activeLeases.delete(key);
    }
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
 * Acquires a single-flight concurrency lease per client IP so overlapping
 * rapid clicks/tabs cannot overwhelm upstream AI providers simultaneously.
 */
export function acquireConcurrencySlot(
  clientId: string,
  now = Date.now()
): ConcurrencySlotResult {
  const existing = activeLeases.get(clientId);
  if (existing && existing.expiresAt > now) {
    return {
      allowed: false,
      retryAfterSeconds: 3,
      release: () => {},
    };
  }

  const token = Symbol('chat-slot');
  activeLeases.set(clientId, {
    token,
    expiresAt: now + CONCURRENCY_LEASE_MS,
  });

  let released = false;
  return {
    allowed: true,
    retryAfterSeconds: 0,
    release: () => {
      if (released) return;
      released = true;
      const current = activeLeases.get(clientId);
      if (current && current.token === token) {
        activeLeases.delete(clientId);
      }
    },
  };
}

/**
 * Enforces per-IP short-burst (4/10s), minute (15/min), and sustained (80/hr) rate limits.
 */
export function checkRateLimit(clientId: string, now = Date.now()): RateLimitResult {
  pruneBuckets(now);

  const existing = buckets.get(clientId) ?? {
    shortBurstTimestamps: [],
    burstTimestamps: [],
    hourlyTimestamps: [],
    lastSeen: now,
  };

  existing.shortBurstTimestamps = existing.shortBurstTimestamps.filter(
    (ts) => now - ts < SHORT_BURST_WINDOW_MS
  );
  existing.burstTimestamps = existing.burstTimestamps.filter(
    (ts) => now - ts < BURST_WINDOW_MS
  );
  existing.hourlyTimestamps = existing.hourlyTimestamps.filter(
    (ts) => now - ts < HOURLY_WINDOW_MS
  );

  if (existing.shortBurstTimestamps.length >= SHORT_BURST_LIMIT) {
    const oldest = existing.shortBurstTimestamps[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((SHORT_BURST_WINDOW_MS - (now - oldest)) / 1000)
    );
    existing.lastSeen = now;
    buckets.set(clientId, existing);
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
      limit: SHORT_BURST_LIMIT,
      resetEpochSeconds: Math.ceil((now + retryAfterSeconds * 1000) / 1000),
      reason: 'short_burst',
    };
  }

  if (existing.burstTimestamps.length >= BURST_LIMIT) {
    const oldest = existing.burstTimestamps[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((BURST_WINDOW_MS - (now - oldest)) / 1000)
    );
    existing.lastSeen = now;
    buckets.set(clientId, existing);
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
      limit: BURST_LIMIT,
      resetEpochSeconds: Math.ceil((now + retryAfterSeconds * 1000) / 1000),
      reason: 'minute_limit',
    };
  }

  if (existing.hourlyTimestamps.length >= HOURLY_LIMIT) {
    const oldest = existing.hourlyTimestamps[0]!;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((HOURLY_WINDOW_MS - (now - oldest)) / 1000)
    );
    existing.lastSeen = now;
    buckets.set(clientId, existing);
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
      limit: HOURLY_LIMIT,
      resetEpochSeconds: Math.ceil((now + retryAfterSeconds * 1000) / 1000),
      reason: 'hourly_limit',
    };
  }

  existing.shortBurstTimestamps.push(now);
  existing.burstTimestamps.push(now);
  existing.hourlyTimestamps.push(now);
  existing.lastSeen = now;
  buckets.set(clientId, existing);

  const remaining = Math.min(
    SHORT_BURST_LIMIT - existing.shortBurstTimestamps.length,
    BURST_LIMIT - existing.burstTimestamps.length,
    HOURLY_LIMIT - existing.hourlyTimestamps.length
  );

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining,
    limit: BURST_LIMIT,
    resetEpochSeconds: Math.ceil((now + BURST_WINDOW_MS) / 1000),
  };
}
