import React from 'react';
import { Text } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import type { LcDashboardFilters } from './index';

interface FilterSummaryProps {
  /** Translated name of the tab, e.g. "Overview". */
  subject: string;
  filters: LcDashboardFilters;
  /** Whether the time window applies to this tab (it only affects Overview). */
  usesTimeWindow?: boolean;
}

/** One line telling which filters the tab is currently showing, hidden when none apply. */
const FilterSummary: React.FC<FilterSummaryProps> = ({ subject, filters, usesTimeWindow = false }) => {
  const { t } = useLanguage();
  const time = usesTimeWindow && filters.timeWindow !== 'all' ? filters.timeWindow : '';
  if (!filters.gender && !filters.pathway && !time) return null;

  const who = filters.gender
    ? t('lc.dashboard.filters.summary.participants', { gender: t(`lc.dashboard.filters.gender.${filters.gender}`) })
    : t('lc.dashboard.filters.summary.allParticipants');
  const parts = [
    t('lc.dashboard.filters.summary.showing', { subject, who }),
    filters.pathway
      ? t('lc.dashboard.filters.summary.pathway', { pathway: t(`lc.dashboard.filters.pathway.${filters.pathway}`) })
      : '',
    time ? t('lc.dashboard.filters.summary.time', { time: t(`lc.dashboard.filters.timeLabel.${time}`) }) : '',
  ].filter(Boolean);

  return (
    <Text fontSize="$sm" color="$textMutedForeground">
      {`${parts.join(', ')}.`}
    </Text>
  );
};

export default FilterSummary;
