export type DailyDateStatus = 'today' | 'latest' | 'upcoming' | 'empty';

export interface DailyDateSelection {
  readonly status: DailyDateStatus;
  readonly date: string | null;
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const NEW_YORK_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const UTC_LONG_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

export function isValidCalendarDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

export function newYorkDate(now: Date): string {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new RangeError('Expected a valid Date instance.');
  }

  let year = '';
  let month = '';
  let day = '';

  for (const part of NEW_YORK_DATE_FORMATTER.formatToParts(now)) {
    if (part.type === 'year') {
      year = part.value;
    } else if (part.type === 'month') {
      month = part.value;
    } else if (part.type === 'day') {
      day = part.value;
    }
  }

  return `${year}-${month}-${day}`;
}

export function selectDailyDate(
  dates: readonly string[],
  today: string,
): DailyDateSelection {
  let latestBefore: string | null = null;
  let firstUpcoming: string | null = null;

  for (const date of dates) {
    if (date === today) {
      return { status: 'today', date };
    }
    if (date < today) {
      if (latestBefore === null || date > latestBefore) {
        latestBefore = date;
      }
    } else if (firstUpcoming === null || date < firstUpcoming) {
      firstUpcoming = date;
    }
  }

  if (latestBefore !== null) {
    return { status: 'latest', date: latestBefore };
  }

  if (firstUpcoming !== null) {
    return { status: 'upcoming', date: firstUpcoming };
  }

  return { status: 'empty', date: null };
}

export function formatDailyDateLabel(isoDate: string): string {
  if (!isValidCalendarDate(isoDate)) {
    throw new RangeError(`Invalid calendar date "${isoDate}".`);
  }

  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  const day = Number(isoDate.slice(8, 10));

  return UTC_LONG_DATE_FORMATTER.format(new Date(Date.UTC(year, month - 1, day)));
}
