import { isAllowedOrigin } from '@/lib/chat-security';
import {
  bookGoogleCalendarSlot,
  BookSlotInputSchema,
  CalendarConfigError,
  CalendarConflictError,
  isCalendarConfigured,
} from '@/lib/google-calendar';
import { checkBookingRateLimit, getClientIp } from '@/lib/rate-limit';

const MAX_BOOK_BODY_BYTES = 4_096;

export async function POST(req: Request) {
  try {
    if (!isAllowedOrigin(req)) {
      return new Response(JSON.stringify({ error: 'Origin not permitted.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!isCalendarConfigured()) {
      return new Response(
        JSON.stringify({
          error: 'Google Calendar booking is temporarily unavailable.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const contentType = req.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return new Response(
        JSON.stringify({ error: 'Expected application/json.' }),
        { status: 415, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BOOK_BODY_BYTES) {
      return new Response(
        JSON.stringify({ error: 'Request payload too large.' }),
        { status: 413, headers: { 'Content-Type': 'application/json' } }
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(rawBody);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON payload.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const parsed = BookSlotInputSchema.safeParse(json);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid booking details.';
      return new Response(JSON.stringify({ error: firstIssue }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const clientIp = getClientIp(req);
    const bookingRate = checkBookingRateLimit(clientIp);
    if (!bookingRate.allowed) {
      return new Response(
        JSON.stringify({
          error: `Booking limit reached. Please wait ${bookingRate.retryAfterSeconds}s or email dharanessh.md@gmail.com directly.`,
          retryAfterSeconds: bookingRate.retryAfterSeconds,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(bookingRate.retryAfterSeconds),
          },
        }
      );
    }

    const confirmation = await bookGoogleCalendarSlot(parsed.data);
    return new Response(JSON.stringify(confirmation), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (err instanceof CalendarConflictError) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 409,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (err instanceof CalendarConfigError) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const msg =
      err instanceof Error && err.message.includes('outside available booking hours')
        ? err.message
        : 'Unable to complete booking right now. Please try another slot or email dharanessh.md@gmail.com.';
    console.error('[CALENDAR-BOOK] Error:', err);
    return new Response(JSON.stringify({ error: msg }), {
      status: err instanceof Error && msg.includes('outside') ? 400 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
