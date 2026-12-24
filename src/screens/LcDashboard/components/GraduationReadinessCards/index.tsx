import React from 'react';
import { Box, HStack, Text } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import { displayMetric } from '../../utils/reportingMetrics';
import type { GraduationOverviewData } from '../../utils/graduationTypes';

interface GraduationReadinessCardsProps {
  data: GraduationOverviewData;
}

const StatCard: React.FC<{
  label: string;
  value: string | number;
  accentColor?: string;
  percent?: string;
  subtitle?: string;
}> = ({ label, value, accentColor, percent, subtitle }) => (
  <Box
    flex={1}
    minWidth={200}
    bg="$white"
    borderRadius="$xl"
    borderWidth={1}
    borderColor="$borderColor"
    borderLeftWidth={accentColor ? 4 : 1}
    borderLeftColor={accentColor || '$borderColor'}
    p="$4"
  >
    <Text
      fontSize={10}
      fontWeight="$bold"
      color={accentColor || '$textMutedForeground'}
      textTransform="uppercase"
      letterSpacing={1.2}
      mb="$2"
    >
      {label}
    </Text>
    <HStack alignItems="baseline" space="sm">
      <Text fontSize="$2xl" fontWeight="$bold" color={accentColor || '$textForeground'}>
        {value}
      </Text>
      {percent ? (
        <Text fontSize="$sm" color={accentColor || '$textMutedForeground'}>
          {percent}
        </Text>
      ) : null}
    </HStack>
    {subtitle ? (
      <Text fontSize="$xs" color="$textMutedForeground" mt="$1">
        {subtitle}
      </Text>
    ) : null}
  </Box>
);

const GraduationReadinessCards: React.FC<GraduationReadinessCardsProps> = ({ data }) => {
  const { t } = useLanguage();
  const workload = data.coachWorkload ?? data.totalParticipants;
  const percentOf = (count?: number) =>
    workload > 0 && typeof count === 'number' ? `(${Math.round((count / workload) * 100)}%)` : undefined;

  return (
    <HStack flexWrap="wrap" gap="$4">
      <StatCard
        label={t('lc.dashboard.graduation.coachWorkload')}
        value={displayMetric(workload)}
        subtitle={t('lc.dashboard.graduation.coachWorkloadSubtitle')}
      />
      <StatCard
        label={t('lc.dashboard.graduation.readyToGraduate')}
        value={displayMetric(data.readiness?.readyToGraduateCount)}
        percent={percentOf(data.readiness?.readyToGraduateCount)}
        subtitle={t('lc.dashboard.graduation.readySubtitle')}
        accentColor="#8A2542"
      />
      <StatCard
        label={t('lc.dashboard.graduation.nearReady')}
        value={displayMetric(data.readiness?.nearReadyCount)}
        percent={percentOf(data.readiness?.nearReadyCount)}
        subtitle={t('lc.dashboard.graduation.nearReadySubtitle')}
        accentColor="#F59E0B"
      />
      <StatCard
        label={t('lc.dashboard.graduation.notReady')}
        value={displayMetric(data.readiness?.notReadyCount)}
        percent={percentOf(data.readiness?.notReadyCount)}
        subtitle={t('lc.dashboard.graduation.notReadySubtitle')}
        accentColor="#EF4444"
      />
    </HStack>
  );
};

export default GraduationReadinessCards;
