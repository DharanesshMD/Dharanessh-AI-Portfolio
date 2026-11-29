'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Video,
} from 'lucide-react';
import type {
  BookedMeetingResult,
  CalendarDayGroup,
  CalendarSlot,
} from '@/lib/google-calendar';

function formatLocalTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatFullDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function CalendarBookingCard() {
  const [days, setDays] = useState<CalendarDayGroup[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<CalendarSlot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<BookedMeetingResult | null>(null);

  const localTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
    } catch {
      return 'Local time';
    }
  }, []);

  const fetchSlots = useCallback(async () => {
    setLoadingSlots(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/calendar/slots', { cache: 'no-store' });
      const data = (await res.json()) as {
        days?: CalendarDayGroup[];
        error?: string;
      };

      if (!res.ok) {
        setLoadError(data.error ?? 'Unable to load open calendar slots.');
        setDays([]);
        return;
      }

      const nextDays = data.days ?? [];
      setDays(nextDays);
      if (nextDays.length > 0) {
        setSelectedDateKey((prev) =>
          nextDays.some((d) => d.dateKey === prev)
            ? prev
            : nextDays[0]!.dateKey
        );
      } else {
        setSelectedDateKey('');
      }
      setSelectedSlot(null);
    } catch {
      setLoadError('Network error while checking calendar availability.');
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void fetchSlots();
  }, [fetchSlots]);

  const activeDay = useMemo(
    () => days.find((d) => d.dateKey === selectedDateKey) ?? days[0] ?? null,
    [days, selectedDateKey]
  );

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/calendar/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startIso: selectedSlot.startIso,
          name: name.trim(),
          email: email.trim(),
          topic: topic.trim(),
          notes: notes.trim() || undefined,
          website,
        }),
      });

      const data = (await res.json()) as BookedMeetingResult & { error?: string };

      if (!res.ok) {
        setSubmitError(data.error ?? 'Unable to confirm booking.');
        if (res.status === 409) {
          void fetchSlots();
        }
        return;
      }

      setConfirmed(data);
    } catch {
      setSubmitError('Connection error while booking your slot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="bg-accent w-full rounded-3xl border border-emerald-200/70 p-6 font-sans sm:p-8 dark:border-emerald-900/60">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="text-foreground text-lg font-semibold sm:text-xl">
              Meeting Confirmed
            </h3>
            <p className="text-muted-foreground text-sm">
              {confirmed.summary} · Calendar invitation sent to{' '}
              <span className="text-foreground font-medium">{email}</span>.
            </p>
            <div className="bg-background/80 mt-3 rounded-2xl border border-neutral-200/70 p-3.5 text-sm dark:border-neutral-800">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="h-4 w-4 text-[#0171E3]" />
                <span>{formatFullDateTime(confirmed.startIso)}</span>
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                30 minutes · Dharanessh M D (Asia/Kolkata)
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-2">
              {confirmed.meetLink && (
                <a
                  href={confirmed.meetLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0171E3] px-4 py-2 text-xs font-medium text-white hover:bg-blue-600 sm:text-sm"
                >
                  <Video className="h-4 w-4" />
                  <span>Join Google Meet</span>
                </a>
              )}
              {confirmed.htmlLink && (
                <a
                  href={confirmed.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 sm:text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>View in Google Calendar</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmed(null);
                  setSelectedSlot(null);
                  void fetchSlots();
                }}
                className="text-muted-foreground hover:text-foreground cursor-pointer px-3 py-2 text-xs font-medium"
              >
                Book another time
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-accent w-full rounded-3xl border border-neutral-200/70 p-5 font-sans sm:p-7 dark:border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0171E3]/10 text-[#0171E3]">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-foreground text-base font-semibold sm:text-lg">
              Book a 30-Min Call
            </h3>
            <p className="text-muted-foreground text-xs">
              Times shown in {localTimeZone} · Mon–Fri, 10 AM – 7 PM IST
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchSlots()}
          disabled={loadingSlots}
          aria-label="Refresh open slots"
          className="text-muted-foreground hover:text-foreground inline-flex cursor-pointer items-center gap-1 rounded-full border border-neutral-200/80 bg-white/80 px-3 py-1 text-xs font-medium transition-colors disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900"
        >
          <RefreshCw
            className={`h-3 w-3 ${loadingSlots ? 'animate-spin' : ''}`}
          />
          <span>Refresh</span>
        </button>
      </div>

      {loadingSlots ? (
        <div className="text-muted-foreground flex items-center gap-2 py-8 text-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#0171E3]" />
          <span>Checking live availability on Google Calendar...</span>
        </div>
      ) : loadError ? (
        <div className="bg-background/90 mt-4 rounded-2xl border border-amber-200 p-4 text-sm">
          <p className="text-foreground">{loadError}</p>
          <p className="text-muted-foreground mt-1 text-xs">
            You can also reach out directly at{' '}
            <a
              href="mailto:dharanessh.md@gmail.com"
              className="text-[#0171E3] hover:underline"
            >
              dharanessh.md@gmail.com
            </a>
            .
          </p>
        </div>
      ) : days.length === 0 ? (
        <div className="bg-background/90 mt-4 rounded-2xl border border-neutral-200 p-4 text-sm">
          <p className="text-foreground">
            No open 30-minute slots in the next 14 days right now.
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            Email{' '}
            <a
              href="mailto:dharanessh.md@gmail.com"
              className="text-[#0171E3] hover:underline"
            >
              dharanessh.md@gmail.com
            </a>{' '}
            and we&apos;ll find a time!
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {/* Day selector */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {days.map((day) => {
              const isSelected = activeDay?.dateKey === day.dateKey;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(day.dateKey);
                    setSelectedSlot(null);
                    setSubmitError(null);
                  }}
                  className={`flex shrink-0 cursor-pointer flex-col items-start rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'border-[#0171E3] bg-[#0171E3] text-white'
                      : 'border-neutral-200/80 bg-white text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                  }`}
                >
                  <span className="text-xs font-semibold">{day.dayLabel}</span>
                  <span
                    className={`text-[11px] ${
                      isSelected ? 'text-white/80' : 'text-muted-foreground'
                    }`}
                  >
                    {day.slots.length} open
                  </span>
                </button>
              );
            })}
          </div>

          {/* Time slot grid */}
          {activeDay && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {activeDay.slots.map((slot) => {
                const isSelected = selectedSlot?.startIso === slot.startIso;
                return (
                  <button
                    key={slot.startIso}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot);
                      setSubmitError(null);
                    }}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-center text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-[#0171E3] bg-[#0171E3] text-white'
                        : 'border-neutral-200/80 bg-white text-neutral-800 hover:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200'
                    }`}
                  >
                    <div>{formatLocalTime(slot.startIso)}</div>
                    <div
                      className={`text-[10px] ${
                        isSelected ? 'text-white/80' : 'text-muted-foreground'
                      }`}
                    >
                      {slot.istLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Booking form when slot is selected */}
          {selectedSlot && (
            <form
              onSubmit={handleBook}
              className="bg-background/95 space-y-3 rounded-2xl border border-neutral-200/80 p-4 dark:border-neutral-800"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/70 pb-2.5 text-xs dark:border-neutral-800">
                <span className="text-foreground font-medium">
                  Selected: {formatFullDateTime(selectedSlot.startIso)}
                </span>
                <span className="text-muted-foreground">
                  {selectedSlot.istLabel} · 30 min
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  className="bg-background w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-[#0171E3] focus:outline-none dark:border-neutral-700"
                />
                <input
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email for Meet invite"
                  aria-label="Your email"
                  className="bg-background w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-[#0171E3] focus:outline-none dark:border-neutral-700"
                />
              </div>

              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic (e.g., AI/ML Engineer Role, Project Chat)"
                aria-label="Meeting topic"
                className="bg-background w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-[#0171E3] focus:outline-none dark:border-neutral-700"
              />

              <textarea
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes or links"
                aria-label="Optional notes"
                className="bg-background w-full resize-none rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-[#0171E3] focus:outline-none dark:border-neutral-700"
              />

              {/* Honeypot field invisible to human visitors */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                aria-hidden="true"
                className="sr-only"
              />

              {submitError && (
                <p className="text-xs font-medium text-red-600">{submitError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer px-3 py-2 text-xs font-medium"
                >
                  Change slot
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0171E3] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-600 disabled:opacity-60 sm:text-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Booking...</span>
                    </>
                  ) : (
                    <>
                      <Video className="h-3.5 w-3.5" />
                      <span>Confirm & Send Invite</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export default CalendarBookingCard;
