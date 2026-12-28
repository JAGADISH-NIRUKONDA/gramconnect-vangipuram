export type StaffRouteKey =
  | 'overview'
  | 'complaints'
  | 'services'
  | 'field-visits'
  | 'resolution'
  | 'history'
  | 'performance';

export interface StaffProfile {
  id: string;
  name: string;
  role: string;
  wardNumbers: number[];
}

export interface StaffNavItem {
  key: StaffRouteKey;
  label: string;
  labelTe: string;
  path: string;
  badgeCount?: number;
}

export const STAFF_NAV_ITEMS: readonly StaffNavItem[] = [
  { key: 'overview', label: 'Overview', labelTe: 'అవలోకనం', path: '/staff' },
  { key: 'complaints', label: 'Assigned Complaints', labelTe: 'కేటాయించిన ఫిర్యాదులు', path: '/staff/complaints' },
  { key: 'services', label: 'Service Requests', labelTe: 'సేవా అభ్యర్థనలు', path: '/staff/services' },
  { key: 'field-visits', label: 'Field Visit Reports', labelTe: 'క్షేత్ర సందర్శన నివేదికలు', path: '/staff/field-visits' },
  { key: 'history', label: 'Task History', labelTe: 'పని చరిత్ర', path: '/staff/history' },
  { key: 'performance', label: 'Performance', labelTe: 'పనితీరు', path: '/staff/performance' },
] as const;
