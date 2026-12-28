export type ServiceCategory =
  | 'WATER_CONNECTION'
  | 'CERTIFICATE_ASSISTANCE'
  | 'RESIDENCE_VERIFICATION'
  | 'PROPERTY_TAX'
  | 'NEW_STREETLIGHT'
  | 'BUILDING_PERMISSION'
  | 'SANITATION_SERVICE'
  | 'OTHER';

export interface ServiceCategoryInfo {
  code: ServiceCategory;
  labelEn: string;
  labelTe: string;
  estimatedDays: number;
}

export const SERVICE_CATEGORIES: readonly ServiceCategoryInfo[] = [
  { code: 'WATER_CONNECTION', labelEn: 'Water Tap Connection', labelTe: 'నీటి కుళాయి కనెక్షన్', estimatedDays: 7 },
  { code: 'CERTIFICATE_ASSISTANCE', labelEn: 'Certificate Assistance', labelTe: 'సర్టిఫికెట్ సహాయం', estimatedDays: 5 },
  { code: 'RESIDENCE_VERIFICATION', labelEn: 'Residence Verification', labelTe: 'నివాస ధృవీకరణ', estimatedDays: 4 },
  { code: 'PROPERTY_TAX', labelEn: 'Property Tax Assessment', labelTe: 'ఆస్తి పన్ను మదింపు', estimatedDays: 7 },
  { code: 'NEW_STREETLIGHT', labelEn: 'New Streetlight Request', labelTe: 'కొత్త వీధి దీపం అభ్యర్థన', estimatedDays: 10 },
  { code: 'BUILDING_PERMISSION', labelEn: 'Building Permission', labelTe: 'భవన నిర్మాణ అనుమతి', estimatedDays: 15 },
  { code: 'SANITATION_SERVICE', labelEn: 'Sanitation Service', labelTe: 'పారిశుధ్య సేవ', estimatedDays: 3 },
  { code: 'OTHER', labelEn: 'Other Service', labelTe: 'ఇతర సేవలు', estimatedDays: 7 },
] as const;

const CATEGORY_SET = new Set<string>(SERVICE_CATEGORIES.map((c) => c.code));

export function isValidServiceCategory(value: unknown): value is ServiceCategory {
  return typeof value === 'string' && CATEGORY_SET.has(value);
}

export function listServiceCategories(): readonly ServiceCategoryInfo[] {
  return SERVICE_CATEGORIES;
}
