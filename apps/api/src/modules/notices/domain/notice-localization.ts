import type { Notice, NoticeCategory } from './notice.entity';

export type NoticeLanguage = 'en' | 'te';

export interface LocalizedNotice extends Notice {
  displayTitle: string;
  displayBody: string;
  language: NoticeLanguage;
}

export const NOTICE_CATEGORY_LABELS: Record<
  NoticeCategory,
  { en: string; te: string }
> = {
  GRAM_SABHA: { en: 'Gram Sabha', te: 'గ్రామ సభ' },
  WATER_SUPPLY: { en: 'Water Supply', te: 'నీటి సరఫరా' },
  HEALTH: { en: 'Health & Sanitation', te: 'ఆరోగ్యం & పారిశుధ్యం' },
  TAX_DEADLINE: { en: 'Tax Deadline', te: 'పన్ను గడువు' },
  POWER_OUTAGE: { en: 'Power Outage', te: 'విద్యుత్ అంతరాయం' },
  SCHEME_UPDATE: { en: 'Scheme Update', te: 'పథకం నవీకరణ' },
  EMERGENCY: { en: 'Emergency Alert', te: 'అత్యవసర ప్రకటన' },
  GENERAL: { en: 'General Notice', te: 'సాధారణ ప్రకటన' },
};

export function localizeNotice(
  notice: Notice,
  lang: NoticeLanguage = 'en',
): LocalizedNotice {
  const useTelugu = lang === 'te';
  return {
    ...notice,
    displayTitle: useTelugu && notice.titleTe ? notice.titleTe : notice.title,
    displayBody: useTelugu && notice.bodyTe ? notice.bodyTe : notice.body,
    language: lang,
  };
}
