import {
  NavbarActionButton,
  NavbarAnnouncement,
  NavbarBrand,
  NavbarItem,
  NavbarUser,
  NavbarUserMenuItem
} from './top-navbar.models';

export const IBSS_NAVBAR_BRAND: NavbarBrand = {
  fullName: 'Iglesia Bautista Soberano Señor',
  logoUrl: '/images/brand/logo.webp',
  logoLightUrl: '/images/brand/logo.webp',
  logoDarkUrl: '/images/brand/logo-blanco.webp',
  logoAlt: 'Logo oficial Iglesia Bautista Soberano Señor (IBSS)',
  iconOnly: true,
  route: '/',
  ariaLabel: 'Iglesia Bautista Soberano Señor — Inicio'
};

export const PUBLIC_USER_MENU_ITEMS: readonly NavbarUserMenuItem[] = [
  {
    id: 'portal',
    kind: 'route',
    label: 'Portal ministerial',
    icon: 'grid',
    route: '/communications'
  },
  {
    id: 'logout',
    kind: 'action',
    label: 'Cerrar sesión',
    icon: 'logout',
    danger: true,
    dividerBefore: true
  }
];

export function buildLiveAnnouncement(hasLiveNow: boolean): NavbarAnnouncement | null {
  if (!hasLiveNow) {
    return null;
  }
  return {
    id: 'live-now-banner',
    badge: 'En vivo',
    message: 'Estamos transmitiendo nuestro culto en directo.',
    mobileMessage: 'Culto en directo',
    tone: 'live',
    actionLabel: 'Ver ahora',
    actionRoute: '/envivo',
    dismissible: true
  };
}

export function buildPublicNavbarItems(hasLiveNow = false): readonly NavbarItem[] {
  return [
    { id: 'home', kind: 'route', label: 'Inicio', route: '/', exact: true },
    { id: 'conocenos', kind: 'route', label: 'Conócenos', route: '/conocenos' },
    { id: 'sermones', kind: 'route', label: 'Sermones', route: '/sermones' },
    { id: 'visitanos', kind: 'route', label: 'Visítanos', route: '/visitanos' },
    {
      id: 'envivo',
      kind: 'route',
      label: hasLiveNow ? 'En vivo ahora' : 'En vivo',
      route: '/envivo',
      indicator: hasLiveNow ? 'live' : 'none'
    },
    { id: 'ayuda', kind: 'route', label: 'Ayuda', route: '/ayuda' },
    { id: 'donaciones', kind: 'route', label: 'Donaciones', route: '/donaciones' }
  ];
}

export function buildPublicNavbarActions(isAuthenticated: boolean): readonly NavbarActionButton[] {
  const searchAction: NavbarActionButton = {
    id: 'search',
    kind: 'action',
    label: 'Buscar',
    icon: 'search',
    iconOnly: true,
    ariaLabel: 'Buscar',
    showInMobile: false
  };

  if (isAuthenticated) {
    return [searchAction];
  }

  return [
    searchAction,
    {
      id: 'login',
      kind: 'route',
      label: 'Ingresar',
      route: '/auth/login',
      variant: 'primary',
      icon: 'user',
      iconOnly: true,
      ariaLabel: 'Ingresar al portal',
      showInMobile: false
    }
  ];
}

export function toNavbarUser(
  user: { readonly fullName: string; readonly email: string } | null
): NavbarUser | null {
  if (!user) {
    return null;
  }
  return {
    name: user.fullName,
    subtitle: user.email
  };
}
