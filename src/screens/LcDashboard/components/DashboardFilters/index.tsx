import React from 'react';
import { Box, HStack, LucideIcon, Pressable, Select, Text, VStack } from '@ui';
import { filterStyles } from '../../../../components/Filter/Styles';
import { useLanguage } from '@contexts/LanguageContext';
import { useScopeOptions, type ScopeOption } from '../../utils/useScopeOptions';

export interface LcDashboardFilters {
  timeWindow: string;
  gender: string;
  pathway: string;
  /** Scope narrowing, only offered on the supervisor / admin Coach page. Empty means everything in scope. */
  provinceId: string;
  siteId: string;
  coachId: string;
  /** YYYY-MM-DD enrollment range, set by the Participants Report only. */
  dateFrom?: string;
  dateTo?: string;
  programFrom?: string;
  programTo?: string;
}

export const DEFAULT_LC_FILTERS: LcDashboardFilters = {
  timeWindow: 'all',
  gender: '',
  pathway: '',
  provinceId: '',
  siteId: '',
  coachId: '',
};

const TIME_WINDOWS = ['all', '30d', '90d', '6m', '1y'] as const;
const GENDERS = ['female', 'male', 'other'] as const;
const PATHWAYS = ['employment', 'entrepreneurship'] as const;
const ALL = 'all';

interface DashboardFiltersProps {
  filters: LcDashboardFilters;
  onChange: (changes: Partial<LcDashboardFilters>) => void;
  /** Adds Province / Site / Coach selects, for the supervisor / admin Coach page. */
  showScope?: boolean;
}

const DashboardFilters: React.FC<DashboardFiltersProps> = ({ filters, onChange, showScope = false }) => {
  const { t } = useLanguage();
  const { provinces, sites, coaches, lockedProvince } = useScopeOptions(filters.provinceId, filters.siteId, showScope);
  const withAll = (allLabel: string, options: ScopeOption[]) => [{ label: allLabel, value: ALL }, ...options];

  const field = (
    value: string,
    options: { label: string; value: string }[],
    onSelect: (next: string) => void,
    placeholder: string,
    keepAllLabel = false,
  ) => (
    <Box minWidth={110} flexGrow={1} flexShrink={1} flexBasis={120} maxWidth={150}>
      <Select options={options} value={value} onChange={onSelect} placeholder={keepAllLabel ? placeholder : placeholder.replace(/^All /, '')} {...filterStyles.input} />
    </Box>
  );

  return (
    <VStack {...filterStyles.container} mt={0}>
      <HStack {...filterStyles.titleContainer}>
        <HStack alignItems="center">
          <LucideIcon name="Filter" size={16} color="$mutedForeground" />
          <Text {...filterStyles.titleText}>{t('common.filters')}</Text>
        </HStack>
        <Pressable
          onPress={() => onChange(DEFAULT_LC_FILTERS)}
          accessibilityRole="button"
          accessibilityLabel={t('common.clear')}
        >
          <Text {...filterStyles.clearLinkText} $web-cursor="pointer">
            {t('common.clear')}
          </Text>
        </Pressable>
      </HStack>
      <HStack gap="$2" flexWrap="wrap" alignItems="center">
      {field(
        filters.timeWindow,
        TIME_WINDOWS.map(value => ({ label: t(`lc.dashboard.filters.time.${value}`), value })),
        next => onChange({ timeWindow: next }),
        t('lc.dashboard.filters.time.all'),
        true,
      )}
      {showScope ? (
        <>
          {field(
            lockedProvince?.value || filters.provinceId,
            lockedProvince ? [lockedProvince] : withAll(t('lc.dashboard.filters.allProvinces'), provinces),
            // A different province invalidates the chosen site and coach.
            next => onChange({ provinceId: next === ALL ? '' : next, siteId: '', coachId: '' }),
            t('lc.dashboard.filters.allProvinces'),
          )}
          {field(
            filters.siteId,
            withAll(t('lc.dashboard.filters.allSites'), sites),
            next => onChange({ siteId: next === ALL ? '' : next, coachId: '' }),
            t('lc.dashboard.filters.allSites'),
          )}
          {field(
            filters.coachId,
            withAll(t('lc.dashboard.filters.allCoaches'), coaches),
            next => onChange({ coachId: next === ALL ? '' : next }),
            t('lc.dashboard.filters.allCoaches'),
          )}
        </>
      ) : null}
      {field(
        filters.gender,
        [
          { label: t('lc.dashboard.filters.allGenders'), value: ALL },
          ...GENDERS.map(value => ({ label: t(`lc.dashboard.filters.gender.${value}`), value })),
        ],
        next => onChange({ gender: next === ALL ? '' : next }),
        t('lc.dashboard.filters.allGenders'),
      )}
      {field(
        filters.pathway,
        [
          { label: t('lc.dashboard.filters.allPathways'), value: ALL },
          ...PATHWAYS.map(value => ({ label: t(`lc.dashboard.filters.pathway.${value}`), value })),
        ],
        next => onChange({ pathway: next === ALL ? '' : next }),
        t('lc.dashboard.filters.allPathways'),
      )}
      </HStack>
    </VStack>
  );
};

export default DashboardFilters;
