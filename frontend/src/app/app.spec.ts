import { describe, expect, it } from 'vitest';
import { isPublicSiteRoute } from './app';

describe('isPublicSiteRoute', () => {
  it('returns true for all public portal routes, subroutes, fragments and query params', () => {
    const publicUrls = [
      '/',
      '/?ref=home',
      '/#eventos',
      '/conocenos',
      '/conocenos/',
      '/conocenos#que-creemos',
      '/sermones',
      '/sermones/la-justicia-de-dios',
      '/sermones?series=romanos',
      '/visitanos',
      '/visitanos#como-llegar',
      '/envivo',
      '/envivo/culto-dominical',
      '/ayuda',
      '/ayuda/como-ser-salvo',
      '/ayuda#acompanamiento',
      '/donaciones',
      '/donaciones#canales-oficiales'
    ];

    for (const url of publicUrls) {
      expect(isPublicSiteRoute(url), `expected ${url} to be public`).toBe(true);
    }
  });

  it('returns false for auth, forbidden and internal ministry workspace routes', () => {
    const privateUrls = [
      '/auth/login',
      '/forbidden',
      '/communications',
      '/broadcasting',
      '/sermons',
      '/schedules',
      '/events',
      '/ministries',
      '/pastoral-care',
      '/donations',
      '/security'
    ];

    for (const url of privateUrls) {
      expect(isPublicSiteRoute(url), `expected ${url} to be private`).toBe(false);
    }
  });
});
