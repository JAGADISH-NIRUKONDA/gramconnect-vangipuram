export type ComplaintCategory =
  | 'WATER_SUPPLY'
  | 'SANITATION'
  | 'STREETLIGHTS'
  | 'ROADS'
  | 'DRAINAGE'
  | 'ELECTRICITY'
  | 'PUBLIC_PROPERTY'
  | 'OTHER';

export interface ComplaintCategoryInfo {
  code: ComplaintCategory;
  labelEn: string;
  labelTe: string;
  defaultSlaHours: number;
}

export const COMPLAINT_CATEGORIES: readonly ComplaintCategoryInfo[] = [
  { code: 'WATER_SUPPLY', labelEn: 'Water Supply', labelTe: 'నీటి సరఫరా', defaultSlaHours: 24 },
  { code: 'SANITATION', labelEn: 'Sanitation', labelTe: 'పారిశుధ్యం', defaultSlaHours: 24 },
  { code: 'STREETLIGHTS', labelEn: 'Streetlights', labelTe: 'వీధి దీపాలు', defaultSlaHours: 48 },
  { code: 'ROADS', labelEn: 'Roads', labelTe: 'రోడ్లు', defaultSlaHours: 120 },
  { code: 'DRAINAGE', labelEn: 'Drainage', labelTe: 'డ్రైనేజీ', defaultSlaHours: 48 },
  { code: 'ELECTRICITY', labelEn: 'Electricity', labelTe: 'విద్యుత్', defaultSlaHours: 24 },
  { code: 'PUBLIC_PROPERTY', labelEn: 'Public Property', labelTe: 'ప్రజా ఆస్తి', defaultSlaHours: 96 },
  { code: 'OTHER', labelEn: 'Other', labelTe: 'ఇతరాలు', defaultSlaHours: 72 },
] as const;

const CATEGORY_SET = new Set<string>(COMPLAINT_CATEGORIES.map((c) => c.code));

export function isValidComplaintCategory(value: unknown): value is ComplaintCategory {
  return typeof value === 'string' && CATEGORY_SET.has(value);
}

export function listComplaintCategories(): readonly ComplaintCategoryInfo[] {
  return COMPLAINT_CATEGORIES;
}
