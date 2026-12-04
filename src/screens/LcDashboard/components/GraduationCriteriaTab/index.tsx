import React, { useCallback, useEffect, useState } from 'react';
import { Box, VStack, Text } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth } from '@contexts/AuthContext';
import logger from '@utils/logger';
import GraduationReadinessCards from '../GraduationReadinessCards';
import GraduationRateSummary from './GraduationRateSummary';
import IndicatorDistributionGrid from './IndicatorDistributionGrid';
import { fetchGraduationOverview } from '../../../../services/bracReporting/bracReportingService';
import type { GraduationOverviewResponse } from '../../utils/graduationTypes';

const GraduationCriteriaTab: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const coachId = user?.id;

  const [overview, setOverview] = useState<GraduationOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!coachId) {
      setOverviewError(t('lc.dashboard.missingCoachId'));
      return;
    }
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const result = await fetchGraduationOverview(coachId);
      setOverview(result);
    } catch (err: any) {
      logger.error('Failed to fetch graduation overview', err);
      setOverviewError(err?.message || t('lc.dashboard.graduation.fetchOverviewError'));
    } finally {
      setOverviewLoading(false);
    }
  }, [coachId, t]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const data = overview?.data;

  return (
    <VStack space="lg" width="100%">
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
          <GraduationReadinessCards data={data} />
          <GraduationRateSummary data={data} />
          <IndicatorDistributionGrid distribution={data.indicatorDistribution} />
        </>
      ) : null}
    </VStack>
  );
};

export default GraduationCriteriaTab;
