import { isAllowedOrigin } from '@/lib/chat-security';
import {
  BOOKING_CONFIG,
  CalendarConfigError,
  getAvailableCalendarDays,
  isCalendarConfigured,
} from '@/lib/google-calendar';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(req: Request) {
  try {
    if (!isAllowedOrigin(req)) {
      return new Response(JSON.stringify({ error: 'Origin not permitted.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const clientIp = getClientIp(req);
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      return new Response(
        JSON.stringify({
          error: `Too many requests. Please wait ${rate.retryAfterSeconds}s.`,
          retryAfterSeconds: rate.retryAfterSeconds,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      );
    }

    if (!isCalendarConfigured()) {
      return new Response(
        JSON.stringify({
          configured: false,
          error: 'Google Calendar booking is not configured yet.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const days = await getAvailableCalendarDays();
    return new Response(
      JSON.stringify({
        configured: true,
        timeZone: BOOKING_CONFIG.timeZone,
        durationMinutes: BOOKING_CONFIG.slotDurationMinutes,
        days,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    if (err instanceof CalendarConfigError) {
      return new Response(
        JSON.stringify({ configured: false, error: err.message }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }
    console.error('[CALENDAR-SLOTS] Error:', err);
    return new Response(
      JSON.stringify({ error: 'Unable to load open calendar slots right now.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
