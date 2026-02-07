import { format, parseISO } from 'date-fns';

/**
 * Format an ISO date string to a short time like "14:32"
 */
export function formatTime(isoString: string | null): string {
  if (!isoString) return '--:--';
  try {
    return format(parseISO(isoString), 'HH:mm');
  } catch {
    return '--:--';
  }
}

/**
 * Parse the transport API duration string "00d00:43:00" into a readable form.
 * Returns e.g. "43 min" or "1h 23min"
 */
export function formatDuration(duration: string): string {
  const match = duration.match(/(\d+)d(\d+):(\d+):(\d+)/);
  if (!match) return duration;

  const days = parseInt(match[1], 10);
  const hours = parseInt(match[2], 10) + days * 24;
  const minutes = parseInt(match[3], 10);

  if (hours > 0) {
    return `${hours}h ${minutes.toString().padStart(2, '0')}min`;
  }
  return `${minutes} min`;
}

/**
 * Get the number of transfers from a connection's sections.
 * Transfers = number of journey sections - 1
 */
export function countTransfers(sections: { journey: unknown | null }[]): number {
  const journeySections = sections.filter((s) => s.journey !== null);
  return Math.max(0, journeySections.length - 1);
}

/**
 * Format a date for the API: YYYY-MM-DD
 */
export function formatDateForApi(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/**
 * Format a time for the API: HH:mm
 */
export function formatTimeForApi(date: Date): string {
  return format(date, 'HH:mm');
}

/**
 * Calculate waiting time between two ISO timestamps in minutes.
 */
export function calculateWaitMinutes(
  arrival: string | null,
  departure: string | null
): number | null {
  if (!arrival || !departure) return null;
  try {
    const arrTime = parseISO(arrival).getTime();
    const depTime = parseISO(departure).getTime();
    const diff = Math.round((depTime - arrTime) / 60000);
    return diff > 0 ? diff : null;
  } catch {
    return null;
  }
}
