import React, { useCallback, useEffect, useState } from 'react';
import { Box, VStack, Text } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import logger from '@utils/logger';
import GraduationReadinessCards from '../GraduationReadinessCards';
import GraduationRateSummary from './GraduationRateSummary';
import FilterSummary from '../DashboardFilters/FilterSummary';
import type { LcDashboardFilters } from '../DashboardFilters';
import IndividualReadinessTab from '../IndividualReadinessTab';
import IndicatorDistributionGrid from './IndicatorDistributionGrid';
import { fetchGraduationCriteria } from '../../../../services/bracReporting/bracReportingService';
import type { GraduationOverviewResponse } from '../../utils/graduationTypes';

interface GraduationCriteriaTabProps {
  filters: LcDashboardFilters;
  /** True on the supervisor / admin Coach page, where participants come from the scoped API. */
  scoped?: boolean;
}

const GraduationCriteriaTab: React.FC<GraduationCriteriaTabProps> = ({ filters, scoped = false }) => {
  const { t } = useLanguage();

  const [overview, setOverview] = useState<GraduationOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const result = await fetchGraduationCriteria(filters);
      setOverview(result);
    } catch (err: any) {
      logger.error('Failed to fetch graduation overview', err);
      setOverviewError(err?.message || t('lc.dashboard.graduation.fetchOverviewError'));
    } finally {
      setOverviewLoading(false);
    }
  }, [filters.gender, filters.pathway, filters.provinceId, filters.siteId, filters.coachId, filters.dateFrom, filters.dateTo, filters.programFrom, filters.programTo, t]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const data = overview?.data;

  return (
    <VStack space="lg" width="100%">
      <FilterSummary subject={t('lc.dashboard.tabs.graduationCriteria')} filters={filters} />
      {overviewLoading && !data ? (
        <Text fontSize="$sm" color="$textMutedForeground">
          {t('common.loading')}
        </Text>
      ) : overviewError ? (
        <Box bg="$error50" borderRadius="$md" p="$3">
          <Text fontSize="$sm" color="$error700">
            {overviewError}
          </Text>
        </Box>
      ) : data ? (
        <>
          <GraduationRateSummary data={data} />
          <GraduationReadinessCards data={data} />
        </>
      ) : null}

            {data ? (
        <IndicatorDistributionGrid distribution={data.indicatorDistribution} />
      ) : null}

      <Box borderTopWidth={1} borderColor="$borderLight200" pt="$2" />

      <IndividualReadinessTab filters={filters} scoped={scoped} />
    </VStack>
  );
};

export default GraduationCriteriaTab;
