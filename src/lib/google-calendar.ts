import { z } from 'zod';

export const BOOKING_CONFIG = {
  timeZone: 'Asia/Kolkata',
  istOffsetMinutes: 330,
  startHourIst: 10, // 10:00 AM IST
  endHourIst: 19, // 7:00 PM IST (last 30-min slot starts at 6:30 PM IST)
  slotDurationMinutes: 30,
  bufferMinutes: 15,
  minNoticeMinutes: 120,
  daysAhead: 14,
  workDays: new Set([1, 2, 3, 4, 5]), // Mon-Fri
} as const;

export interface CalendarSlot {
  startIso: string;
  endIso: string;
  istLabel: string;
}

export interface CalendarDayGroup {
  dateKey: string;
  dayLabel: string;
  slots: CalendarSlot[];
}

export interface BookedMeetingResult {
  booked: true;
  summary: string;
  startIso: string;
  endIso: string;
  timeZone: string;
  meetLink: string | null;
  htmlLink: string | null;
}

export class CalendarConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalendarConfigError';
  }
}

export class CalendarConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalendarConflictError';
  }
}

export const BookSlotInputSchema = z.object({
  startIso: z.string().min(10).max(64),
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(120),
  topic: z
    .string()
    .trim()
    .min(2, 'Please enter a brief topic (e.g. AI/ML Role or Project).')
    .max(120),
  notes: z.string().trim().max(500).optional(),
  website: z.string().max(0).optional(), // Honeypot must remain empty
});

export type BookSlotInput = z.infer<typeof BookSlotInputSchema>;

interface BusyInterval {
  startMs: number;
  endMs: number;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function getCalendarCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  const calendarId = process.env.GOOGLE_CALENDAR_ID?.trim() || 'primary';

  if (!clientId || !clientSecret || !refreshToken) {
    throw new CalendarConfigError('Google Calendar credentials are not configured.');
  }

  return { clientId, clientSecret, refreshToken, calendarId };
}

export function isCalendarConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim() &&
      process.env.GOOGLE_REFRESH_TOKEN?.trim()
  );
}

/**
 * Exchanges the stored OAuth refresh token for a short-lived Google Calendar access token.
 */
async function getGoogleAccessToken(): Promise<{
  accessToken: string;
  calendarId: string;
}> {
  const { clientId, clientSecret, refreshToken, calendarId } =
    getCalendarCredentials();

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
    cache: 'no-store',
  });

  const data = (await res.json()) as {
    access_token?: string;
    error?: string;
  };

  if (!res.ok || !data.access_token) {
    console.error('[CALENDAR] OAuth token exchange failed:', data.error ?? res.status);
    throw new Error('Unable to authenticate with Google Calendar.');
  }

  return { accessToken: data.access_token, calendarId };
}

/**
 * Queries Google Calendar FreeBusy API for busy windows between timeMin and timeMax.
 */
async function queryFreeBusy(
  accessToken: string,
  calendarId: string,
  timeMinIso: string,
  timeMaxIso: string
): Promise<BusyInterval[]> {
  const res = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: timeMinIso,
      timeMax: timeMaxIso,
      timeZone: BOOKING_CONFIG.timeZone,
      items: [{ id: calendarId }],
    }),
    cache: 'no-store',
  });

  const payload = (await res.json()) as {
    calendars?: Record<
      string,
      { busy?: Array<{ start: string; end: string }>; errors?: unknown[] }
    >;
  };

  if (!res.ok || payload.calendars?.[calendarId]?.errors) {
    console.error('[CALENDAR] FreeBusy query failed:', res.status);
    throw new Error('Unable to fetch calendar availability right now.');
  }

  const rawBusy = payload.calendars?.[calendarId]?.busy ?? [];
  return rawBusy
    .map((b) => ({
      startMs: Date.parse(b.start),
      endMs: Date.parse(b.end),
    }))
    .filter((b) => Number.isFinite(b.startMs) && Number.isFinite(b.endMs));
}

function getIstComponents(utcMs: number) {
  const shifted = new Date(utcMs + BOOKING_CONFIG.istOffsetMinutes * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(), // 0-indexed
    day: shifted.getUTCDate(),
    weekday: shifted.getUTCDay(), // 0=Sun..6=Sat
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
}

function istToUtcMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): number {
  return (
    Date.UTC(year, month, day, hour, minute, 0, 0) -
    BOOKING_CONFIG.istOffsetMinutes * 60_000
  );
}

function formatIstSlotLabel(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const minStr = String(minute).padStart(2, '0');
  return `${hour12}:${minStr} ${period} IST`;
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function hasBusyConflict(
  slotStartMs: number,
  slotEndMs: number,
  busyIntervals: BusyInterval[]
): boolean {
  const bufferMs = BOOKING_CONFIG.bufferMinutes * 60_000;
  return busyIntervals.some(
    (b) => slotStartMs < b.endMs + bufferMs && slotEndMs > b.startMs - bufferMs
  );
}

/**
 * Computes open 30-minute slots across upcoming Mon-Fri days in Asia/Kolkata,
 * filtered against real Google Calendar busy events with buffer protection.
 */
export function buildAvailableDaysFromBusy(
  busyIntervals: BusyInterval[],
  now = new Date()
): CalendarDayGroup[] {
  const nowMs = now.getTime();
  const minStartMs = nowMs + BOOKING_CONFIG.minNoticeMinutes * 60_000;
  const baseIst = getIstComponents(nowMs);
  const slotDurationMs = BOOKING_CONFIG.slotDurationMinutes * 60_000;

  const days: CalendarDayGroup[] = [];

  for (let offset = 0; offset < BOOKING_CONFIG.daysAhead; offset++) {
    const dayUtcNoon =
      Date.UTC(baseIst.year, baseIst.month, baseIst.day + offset, 12, 0, 0) -
      BOOKING_CONFIG.istOffsetMinutes * 60_000;
    const d = getIstComponents(dayUtcNoon);

    if (!BOOKING_CONFIG.workDays.has(d.weekday)) {
      continue;
    }

    const slots: CalendarSlot[] = [];
    for (
      let hour = BOOKING_CONFIG.startHourIst;
      hour < BOOKING_CONFIG.endHourIst;
      hour++
    ) {
      for (const minute of [0, 30]) {
        const startMs = istToUtcMs(d.year, d.month, d.day, hour, minute);
        const endMs = startMs + slotDurationMs;

        if (startMs < minStartMs) continue;
        if (hasBusyConflict(startMs, endMs, busyIntervals)) continue;

        slots.push({
          startIso: new Date(startMs).toISOString(),
          endIso: new Date(endMs).toISOString(),
          istLabel: formatIstSlotLabel(hour, minute),
        });
      }
    }

    if (slots.length > 0) {
      days.push({
        dateKey: formatDateKey(d.year, d.month, d.day),
        dayLabel: `${WEEKDAY_SHORT[d.weekday]}, ${MONTH_SHORT[d.month]} ${d.day}`,
        slots,
      });
    }
  }

  return days;
}

/**
 * Validates that a visitor-chosen startIso aligns with working hours & notice window.
 */
export function isValidBookableStart(
  startIso: string,
  now = new Date()
): boolean {
  const startMs = Date.parse(startIso);
  if (!Number.isFinite(startMs)) return false;

  const nowMs = now.getTime();
  const minStartMs = nowMs + BOOKING_CONFIG.minNoticeMinutes * 60_000;
  const maxStartMs = nowMs + BOOKING_CONFIG.daysAhead * 86_400_000;
  if (startMs < minStartMs || startMs > maxStartMs) return false;

  const ist = getIstComponents(startMs);
  if (!BOOKING_CONFIG.workDays.has(ist.weekday)) return false;
  if (ist.hour < BOOKING_CONFIG.startHourIst || ist.hour >= BOOKING_CONFIG.endHourIst) {
    return false;
  }
  if (ist.minute !== 0 && ist.minute !== 30) return false;

  // Ensure exact 30-min boundary with zero stray seconds
  const normalizedMs = istToUtcMs(
    ist.year,
    ist.month,
    ist.day,
    ist.hour,
    ist.minute
  );
  return normalizedMs === startMs;
}

/**
 * Fetches live bookable days & slots from Dharanessh's Google Calendar.
 */
export async function getAvailableCalendarDays(): Promise<CalendarDayGroup[]> {
  const { accessToken, calendarId } = await getGoogleAccessToken();
  const now = new Date();
  const timeMinIso = new Date(
    now.getTime() + (BOOKING_CONFIG.minNoticeMinutes - BOOKING_CONFIG.bufferMinutes) * 60_000
  ).toISOString();
  const timeMaxIso = new Date(
    now.getTime() + (BOOKING_CONFIG.daysAhead + 1) * 86_400_000
  ).toISOString();

  const busy = await queryFreeBusy(accessToken, calendarId, timeMinIso, timeMaxIso);
  return buildAvailableDaysFromBusy(busy, now);
}

/**
 * Re-verifies slot availability, creates a Google Calendar event with Google Meet,
 * and sends a calendar invitation to the visitor.
 */
export async function bookGoogleCalendarSlot(
  rawInput: BookSlotInput
): Promise<BookedMeetingResult> {
  const input = BookSlotInputSchema.parse(rawInput);

  const now = new Date();
  if (!isValidBookableStart(input.startIso, now)) {
    throw new Error('Selected slot is outside available booking hours.');
  }

  const startMs = Date.parse(input.startIso);
  const endMs = startMs + BOOKING_CONFIG.slotDurationMinutes * 60_000;
  const bufferMs = BOOKING_CONFIG.bufferMinutes * 60_000;

  const { accessToken, calendarId } = await getGoogleAccessToken();

  // Atomic check immediately before event creation to avoid double-booking
  const busy = await queryFreeBusy(
    accessToken,
    calendarId,
    new Date(startMs - bufferMs - 60_000).toISOString(),
    new Date(endMs + bufferMs + 60_000).toISOString()
  );

  if (hasBusyConflict(startMs, endMs, busy)) {
    throw new CalendarConflictError(
      'That slot was just booked — please choose another time.'
    );
  }

  const startDateIso = new Date(startMs).toISOString();
  const endDateIso = new Date(endMs).toISOString();
  const summary = `Chat with ${input.name} — ${input.topic}`;
  const descriptionLines = [
    'Booked via Dharanessh M D AI Portfolio',
    '',
    `Visitor: ${input.name}`,
    `Email: ${input.email}`,
    `Topic: ${input.topic}`,
  ];
  if (input.notes) {
    descriptionLines.push(`Notes: ${input.notes}`);
  }

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1&sendUpdates=all`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary,
        description: descriptionLines.join('\n'),
        start: {
          dateTime: startDateIso,
          timeZone: BOOKING_CONFIG.timeZone,
        },
        end: {
          dateTime: endDateIso,
          timeZone: BOOKING_CONFIG.timeZone,
        },
        attendees: [
          {
            email: input.email,
            displayName: input.name,
          },
        ],
        conferenceData: {
          createRequest: {
            requestId: crypto.randomUUID(),
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
      cache: 'no-store',
    }
  );

  const eventData = (await res.json()) as {
    summary?: string;
    hangoutLink?: string;
    htmlLink?: string;
    conferenceData?: {
      entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
    };
    error?: { message?: string };
  };

  if (!res.ok) {
    console.error('[CALENDAR] Event creation failed:', res.status, eventData.error);
    throw new Error('Unable to create Google Calendar event right now.');
  }

  const meetLink =
    eventData.hangoutLink ??
    eventData.conferenceData?.entryPoints?.find(
      (ep) => ep.entryPointType === 'video' && typeof ep.uri === 'string'
    )?.uri ??
    null;

  return {
    booked: true,
    summary: eventData.summary ?? summary,
    startIso: startDateIso,
    endIso: endDateIso,
    timeZone: BOOKING_CONFIG.timeZone,
    meetLink,
    htmlLink: eventData.htmlLink ?? null,
  };
}
