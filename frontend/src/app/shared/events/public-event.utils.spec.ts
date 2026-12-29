import {
  formatEventDateLabel,
  formatEventTimeRange,
  formatTime12h,
  mapPublicEventToLandingItem
} from './public-event.utils';

describe('public-event.utils', () => {
  it('formats YYYY-MM-DD into uppercase Spanish weekday and date', () => {
    expect(formatEventDateLabel('2026-12-18')).toBe('VIERNES, 18 DE DICIEMBRE');
  });

  it('formats 24h time into 12h Spanish notation', () => {
    expect(formatTime12h('19:30')).toBe('7:30 p. m.');
    expect(formatTime12h('06:30')).toBe('6:30 a. m.');
    expect(formatTime12h('12:00')).toBe('12:00 p. m.');
    expect(formatTime12h('00:15')).toBe('12:15 a. m.');
  });

  it('formats start and optional end time range', () => {
    expect(formatEventTimeRange('19:30', '21:30')).toBe('7:30 p. m. - 9:30 p. m.');
    expect(formatEventTimeRange('19:30', null)).toBe('7:30 p. m.');
  });

  it('maps PublicChurchEvent to landing ChurchEventItem', () => {
    const item = mapPublicEventToLandingItem({
      id: 'evt-1',
      title: 'Noche de Adoración',
      slug: 'noche-de-adoracion',
      description: 'Alabanza congregacional.',
      eventDate: '2026-12-18',
      startTime: '19:30',
      endTime: '21:30',
      location: 'Templo · IBSS',
      imageUrl: '/images/uploads/events/2026/12/adoracion.webp',
      imageAlt: '',
      imagePosition: '',
      isFeatured: true,
      displayOrder: 1
    });

    expect(item.dateLabel).toBe('VIERNES, 18 DE DICIEMBRE');
    expect(item.timeRange).toBe('7:30 p. m. - 9:30 p. m.');
    expect(item.imageAlt).toBe('Noche de Adoración');
    expect(item.imagePosition).toBe('center 35%');
  });
});
