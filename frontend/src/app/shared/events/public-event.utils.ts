import { PublicChurchEvent } from './public-event.models';

const SPANISH_DAYS = [
  'DOMINGO',
  'LUNES',
  'MARTES',
  'MIÉRCOLES',
  'JUEVES',
  'VIERNES',
  'SÁBADO'
] as const;

const SPANISH_MONTHS = [
  'ENERO',
  'FEBRERO',
  'MARZO',
  'ABRIL',
  'MAYO',
  'JUNIO',
  'JULIO',
  'AGOSTO',
  'SEPTIEMBRE',
  'OCTUBRE',
  'NOVIEMBRE',
  'DICIEMBRE'
] as const;

export function formatEventDateLabel(eventDate: string): string {
  const parts = eventDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return eventDate;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const dayName = SPANISH_DAYS[date.getDay()] ?? '';
  const monthName = SPANISH_MONTHS[month - 1] ?? '';

  return `${dayName}, ${day} DE ${monthName}`;
}

export function formatEventShortDate(eventDate: string): string {
  const parts = eventDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return eventDate;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  const dayName = SPANISH_DAYS[date.getDay()] ?? '';
  const monthName = SPANISH_MONTHS[month - 1] ?? '';
  const dayCap = dayName.charAt(0) + dayName.slice(1).toLowerCase();
  const monthCap = monthName.charAt(0) + monthName.slice(1).toLowerCase();

  return `${dayCap}, ${day} de ${monthCap} de ${year}`;
}

export function formatTime12h(time24: string): string {
  const [rawHours, rawMinutes] = time24.split(':');
  const hours = Number(rawHours);
  const minutes = Number(rawMinutes);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return time24;
  }

  const suffix = hours >= 12 ? 'p. m.' : 'a. m.';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const paddedMinutes = String(minutes).padStart(2, '0');
  return `${hour12}:${paddedMinutes} ${suffix}`;
}

export function formatEventTimeRange(startTime: string, endTime: string | null): string {
  const startLabel = formatTime12h(startTime);
  if (!endTime) {
    return startLabel;
  }
  return `${startLabel} - ${formatTime12h(endTime)}`;
}

export function mapPublicEventToLandingItem(event: PublicChurchEvent) {
  return {
    id: event.id,
    dateLabel: formatEventDateLabel(event.eventDate),
    title: event.title,
    timeRange: formatEventTimeRange(event.startTime, event.endTime),
    location: event.location,
    description: event.description,
    imageUrl: event.imageUrl,
    imageAlt: event.imageAlt || event.title,
    imagePosition: event.imagePosition || 'center 35%'
  };
}
