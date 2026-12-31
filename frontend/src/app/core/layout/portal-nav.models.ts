export type PortalNavIcon =
  | 'communications'
  | 'broadcasting'
  | 'sermons'
  | 'schedules'
  | 'events'
  | 'ministries'
  | 'pastoral'
  | 'donations'
  | 'security';

export interface PortalNavItem {
  readonly label: string;
  readonly route: string;
  readonly icon: PortalNavIcon;
  readonly section: 'portal' | 'account';
  readonly requiredPermissions: readonly string[];
}
