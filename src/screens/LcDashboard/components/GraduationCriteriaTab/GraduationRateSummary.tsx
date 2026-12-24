import React from 'react';
import { Box, HStack, VStack, Text, LucideIcon } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import SimpleMultiLineChart from '@components/charts/SimpleMultiLineChart';
import type { GraduationOverviewData } from '../../utils/graduationTypes';

interface GraduationRateSummaryProps {
  data: GraduationOverviewData;
}

const EXIT_CATEGORY_COLORS: Record<string, string> = {
  graduated: '#059669',
  completed_below_threshold: '#F59E0B',
  dropped_off: '#DC2626',
};

const TIMELINE_SERIES = [
  { id: 'graduated', labelKey: 'lc.dashboard.graduation.exitGraduated', color: '#8A2542', keys: ['graduated'] },
  {
    id: 'failed',
    labelKey: 'lc.dashboard.graduation.exitBelowThreshold',
    color: '#EF4444',
    dashArray: '4 4',
    keys: ['completed_below_threshold', 'failed', 'failedToGraduate'],
  },
  {
    id: 'dropped',
    labelKey: 'lc.dashboard.graduation.exitDroppedOff',
    color: '#64748B',
    dashArray: '2 3',
    keys: ['dropped_off', 'droppedOff'],
  },
];

const readNumber = (row: any, keys: string[]): number => {
  for (const key of keys) {
    const value = Number(row?.[key]);
    if (row?.[key] !== undefined && row?.[key] !== null && Number.isFinite(value)) return value;
  }
  return 0;
};

const GraduationRateSummary: React.FC<GraduationRateSummaryProps> = ({ data }) => {
  const { t } = useLanguage();
  const { graduated, completed_below_threshold: belowThreshold, dropped_off: droppedOff } = data.exitDistribution;
  const totalExits = graduated + belowThreshold + droppedOff;

  // The API only returns months that had exits. Lay the last 6 months out so quiet months plot as 0,
  // and plot each month as the share of that month's exits.
  const apiRows = new Map((data.graduationTimeline as any[]).map(row => [String(row?.month ?? ''), row]));
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { key, label: d.toLocaleString('en', { month: 'short' }) };
  });
  const timelineRows = apiRows.size
    ? months.map(({ key, label }) => {
        const row = apiRows.get(key);
        const values = Object.fromEntries(TIMELINE_SERIES.map(series => [series.id, readNumber(row, series.keys)]));
        const sum = Object.values(values).reduce((a, b) => a + b, 0);
        const scale = sum > 0 ? 100 / sum : 1;
        return {
          month: label,
          counts: values,
          ...Object.fromEntries(Object.entries(values).map(([id, value]) => [id, Math.round(value * scale)])),
        } as Record<string, any>;
      })
    : [];

  const exitRows = [
    { key: 'graduated', label: t('lc.dashboard.graduation.exitGraduated'), value: graduated },
    { key: 'completed_below_threshold', label: t('lc.dashboard.graduation.exitBelowThreshold'), value: belowThreshold },
    { key: 'dropped_off', label: t('lc.dashboard.graduation.exitDroppedOff'), value: droppedOff },
  ];

  return (
    <VStack space="md" width="100%">
      <HStack
        bg="$white"
        borderRadius="$xl"
        borderWidth={1}
        borderColor="$borderColor"
        p="$4"
        gap="$3"
        flexWrap="wrap"
        justifyContent="space-between"
      >
        <VStack flex={1} minWidth={260}>
          <HStack space="xs" alignItems="center" mb="$2">
            <LucideIcon name="Info" size={14} color="$textMutedForeground" />
            <Text fontSize="$sm" fontWeight="$semibold" color="$textForeground">
              {t('lc.dashboard.graduation.overallRate')}
            </Text>
          </HStack>
          <HStack alignItems="baseline" space="sm" flexWrap="wrap">
            <Text fontSize="$3xl" fontWeight="$bold" color="$textForeground">
              {data.graduationRate !== null ? `${data.graduationRate}%` : '—'}
            </Text>
            <Text fontSize="$sm" color="$textMutedForeground">
              {t('lc.dashboard.graduation.overallRateSubtitle', { graduated, totalExits })}
            </Text>
          </HStack>
          <Text fontSize="$xs" color="$textMutedForeground" mt="$1">
            {t('lc.dashboard.graduation.overallRateNote')}
          </Text>
        </VStack>
        <VStack alignItems="flex-end" space="sm">
          <Box bg="$backgroundLight100" borderRadius="$md" px="$3" py="$1">
            <Text fontSize="$xs" color="$textMutedForeground">
              {t('lc.dashboard.graduation.formula')}
            </Text>
          </Box>
          <Box bg="$backgroundLight100" borderRadius="$md" px="$4" py="$2" alignItems="center">
            <Text fontSize={10} fontWeight="$bold" color="$textMutedForeground" textTransform="uppercase">
              {t('lc.dashboard.graduation.totalExitsShort')}
            </Text>
            <Text fontSize="$xl" fontWeight="$bold" color="$textForeground">
              {totalExits}
            </Text>
          </Box>
        </VStack>
      </HStack>

      <HStack flexWrap="wrap" gap="$3">
        <Box flex={1} minWidth={320} bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" p="$4">
          <Text fontSize="$md" fontWeight="$semibold" color="$textForeground" mb="$1">
            {t('lc.dashboard.graduation.exitDistribution')}
          </Text>
          <Text fontSize="$xs" color="$textMutedForeground" mb="$3">
            {t('lc.dashboard.graduation.exitDistributionSubtitle')}
          </Text>
          <VStack space="xl" mt="$2">
            {exitRows.map(row => {
              const pct = totalExits > 0 ? Math.round((row.value / totalExits) * 100) : 0;
              return (
                <VStack key={row.key} space="xs">
                  <HStack justifyContent="space-between">
                    <HStack space="xs" alignItems="center">
                      <Box width={8} height={8} borderRadius="$full" bg={EXIT_CATEGORY_COLORS[row.key]} />
                      <Text fontSize="$xs" color="$textForeground">
                        {row.label}
                      </Text>
                    </HStack>
                    <Text fontSize="$xs" color="$textMutedForeground">
                      {`${pct}% `}
                      <Text fontSize="$xs" color="$textLight400">
                        {t('lc.dashboard.graduation.participantsCount', { count: row.value })}
                      </Text>
                    </Text>
                  </HStack>
                  <Box w="100%" h={6} bg="$backgroundLight100" borderRadius="$full" overflow="hidden">
                    <Box h="100%" borderRadius="$full" bg={EXIT_CATEGORY_COLORS[row.key]} width={`${pct}%`} />
                  </Box>
                </VStack>
              );
            })}
          </VStack>
          <HStack justifyContent="space-between" mt="auto" pt="$3" borderTopWidth={1} borderColor="$borderLight100">
            <Text fontSize="$xs" color="$textMutedForeground">
              {t('lc.dashboard.graduation.totalExits')}
            </Text>
            <Text fontSize="$sm" fontWeight="$bold" color="$textForeground">
              {totalExits}
            </Text>
          </HStack>
        </Box>

        <Box flex={1} minWidth={320} bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" p="$4">
          <Text fontSize="$md" fontWeight="$semibold" color="$textForeground" mb="$1">
            {t('lc.dashboard.graduation.timeline')}
          </Text>
          <Text fontSize="$xs" color="$textMutedForeground" mb="$3">
            {t('lc.dashboard.graduation.timelineSubtitle')}
          </Text>
          {timelineRows.length === 0 ? (
            <VStack alignItems="center" justifyContent="center" minHeight={140} space="xs">
              <LucideIcon name="Clock" size={24} color="#94A3B8" />
              <Text fontSize="$sm" color="$textMutedForeground">
                {t('lc.dashboard.graduation.noTimelineData')}
              </Text>
            </VStack>
          ) : (
            <SimpleMultiLineChart
              title={t('lc.dashboard.graduation.timeline')}
              height={240}
              yMin={0}
              yMax={100}
              series={TIMELINE_SERIES.map(series => ({
                id: series.id,
                label: t(series.labelKey),
                color: series.color,
                dashArray: series.dashArray,
                data: timelineRows.map(row => ({ x: row.month, y: row[series.id], tooltipValue: row.counts[series.id] })),
              }))}
            />
          )}
        </Box>
      </HStack>
    </VStack>
  );
};

export default GraduationRateSummary;
