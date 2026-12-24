import React, { useState } from 'react';
import { Switch } from 'react-native';
import { Box, HStack, LucideIcon, Text, VStack } from '@ui';
import { TabButton } from '@components/Tabs';
import StatCard from '@components/StatCard';
import SimplePieChart from '@components/charts/SimplePieChart';
import SimpleMultiLineChart from '@components/charts/SimpleMultiLineChart';
import type { ReportCard, ReportChart, ReportSection, ReportTopic, Tone } from '../types';
import { NO_VALUE, formatValue } from '../utils/format';
import { participantsReportStyles as styles } from '../Styles';
import { ProgressRow, SectionCard } from './Common';

// Same tab look as the rest of the dashboards: icon tabs in a pale pill.
const TABS = [
  { key: 'snapshot', label: 'Snapshot', icon: 'BarChart' },
  { key: 'graphs', label: 'Graphs', icon: 'TrendingUp' },
];

const SERIES_COLORS = ['#8b2842', '#2563eb', '#d97706', '#059669', '#7c3aed'];

const Breakdown = ({ chart }: { chart: ReportChart }) => {
  const data = chart.series[0]?.data || [];
  // Percentages and scores have a fixed scale; amounts and counts scale to the largest bar.
  const scale =
    chart.unit === 'percent'
      ? 100
      : chart.unit === 'score'
      ? 1
      : Math.max(...data.map(value => value || 0), 1);

  if (!chart.categories.length) {
    return <Text {...styles.emptyText}>No data for the current filters.</Text>;
  }
  return (
    <VStack space="md">
      {chart.categories.map((category, index) => (
        <ProgressRow
          key={category}
          label={category}
          value={formatValue(data[index], chart.unit)}
          ratio={(data[index] || 0) / scale}
        />
      ))}
    </VStack>
  );
};

const Trend = ({ chart }: { chart: ReportChart }) => {
  // Months where a series has no data are left out rather than drawn as zero.
  const months = chart.categories
    .map((label, index) => ({ label, index }))
    .filter(({ index }) => chart.series.every(series => series.data[index] !== null));
  const hasActivity = months.some(({ index }) =>
    chart.series.some(series => Number(series.data[index]) > 0),
  );

  if (!hasActivity) {
    return <Text {...styles.emptyText}>No activity in the last 12 months.</Text>;
  }
  return (
    <SimpleMultiLineChart
      title={chart.title}
      height={280}
      yAxisLabel={chart.yLabel}
      yMin={0}
      yMax={chart.unit === 'percent' ? 100 : chart.unit === 'score' ? 1 : undefined}
      series={chart.series.map((series, position) => ({
        id: series.id,
        label: series.label,
        color: series.color || SERIES_COLORS[position % SERIES_COLORS.length],
        dashArray: series.dashed ? '4 4' : undefined,
        data: months.map(({ label, index }) => ({
          x: label,
          y: series.data[index] as number,
          tooltipValue: series.tooltips?.[index],
        })),
      }))}
    />
  );
};

const BADGE_BG = '#8A2542';

const TONE_COLORS: Record<Tone, string> = { danger: '#DC2626', success: '#16A34A', warning: '#F97316' };

const cardCount = (card: ReportCard) =>
  card.text
    ? card.text
    : card.unavailable ? 'Not available' : card.value === null ? NO_VALUE : formatValue(card.value, card.unit);

const CardGrid = ({ cards }: { cards: ReportCard[] }) => (
  <HStack {...styles.grid}>
    {cards.map(card => (
      <Box key={card.id} flexGrow={1} flexBasis="22%" minWidth={220}>
        <StatCard
          title={card.label}
          count={cardCount(card)}
          subLabel={card.unavailable || card.detail || ''}
          color={card.color || (card.tone ? TONE_COLORS[card.tone] : undefined)}
          containerStyle={card.tint ? { backgroundColor: card.tint } : undefined}
          badgeText={card.badge}
          badgeBg={BADGE_BG}
          badgeTextColor="#FFFFFF"
        />
      </Box>
    ))}
  </HStack>
);

const KeyInsights = ({
  title,
  items,
  tones,
  colors,
}: {
  title?: string;
  items: string[];
  tones?: Tone[];
  colors?: string[];
}) => (
  <VStack {...styles.sectionCard} space="sm">
    <Text {...styles.sectionTitle}>{title || 'Key Insights'}</Text>
    <VStack space="xs">
      {items.map((item, index) => (
        <HStack key={item} space="sm" alignItems="center">
          <Box width={6} height={6} borderRadius="$full" bg={(colors?.[index] ?? TONE_COLORS[tones?.[index] ?? 'success']) as any} />
          <Text {...styles.cell} flex={1}>
            {item}
          </Text>
        </HStack>
      ))}
    </VStack>
  </VStack>
);

const Pie = ({ chart }: { chart: ReportChart }) => {
  const data = chart.series[0]?.data || [];
  const slices = chart.categories.map((label, index) => ({
    label: `${label}: ${formatValue(data[index] ?? 0, chart.unit)}`,
    value: data[index] || 0,
    color: chart.colors?.[index] || SERIES_COLORS[index % SERIES_COLORS.length],
  }));
  if (!slices.some(slice => slice.value > 0)) {
    return <Text {...styles.emptyText}>No data for the current filters.</Text>;
  }
  return <SimplePieChart data={slices} title={chart.title} variant={chart.variant} showLabels={chart.variant !== 'donut'} showLegend />;
};

const renderChart = (chart: ReportChart) =>
  chart.type === 'trend' ? <Trend chart={chart} /> : chart.type === 'pie' ? <Pie chart={chart} /> : <Breakdown chart={chart} />;

const PeriodCards = ({ items }: { items: NonNullable<ReportSection['periodCards']> }) => (
  <HStack {...styles.grid}>
    {items.map(item => (
      <VStack
        key={item.label}
        flexGrow={1}
        flexBasis="28%"
        minWidth={200}
        alignItems="center"
        bg="$backgroundLight50"
        borderWidth={1}
        borderColor="$borderColor"
        borderRadius="$lg"
        py="$3"
        space="xs"
      >
        <Text {...styles.mutedText}>{item.label}</Text>
        <Text fontSize="$2xl" color={(item.color || (item.highlight ? '#16A34A' : '$textForeground')) as any}>
          {item.value === null ? NO_VALUE : formatValue(item.value, item.unit)}
        </Text>
        {!!item.badge && (
          <Box bg={(item.badgeColor || BADGE_BG) as any} borderRadius="$md" px="$2" py={2}>
            <Text fontSize={11} color="#FFFFFF">
              {item.badge}
            </Text>
          </Box>
        )}
      </VStack>
    ))}
  </HStack>
);

/** A graph section with a "Trend Over Time" switch: on shows the line chart, off the alternative view. */
const TrendSection = ({ section }: { section: ReportSection }) => {
  const [trendOn, setTrendOn] = useState(true);
  return (
    <SectionCard
      title={section.title}
      subtitle={section.subtitle}
      right={
        <HStack space="xs" alignItems="center">
          <LucideIcon name="TrendingUp" size={14} color="$textMutedForeground" />
          <Text {...styles.mutedText}>Trend Over Time</Text>
          <Switch value={trendOn} onValueChange={setTrendOn} />
        </HStack>
      }
    >
      {trendOn && section.trend ? renderChart(section.trend) : null}
      {!trendOn && !!section.periodCards?.length && <PeriodCards items={section.periodCards} />}
      {!trendOn && (section.charts ?? []).map(chart => <React.Fragment key={chart.id}>{renderChart(chart)}</React.Fragment>)}
    </SectionCard>
  );
};

const TopicView = ({ topic }: { topic: ReportTopic }) => {
  const [tab, setTab] = useState<'snapshot' | 'graphs'>('snapshot');

  if (topic.comingSoon) {
    return (
      <SectionCard title="Coming Soon">
        <Text {...styles.emptyText}>This indicator will be available soon.</Text>
      </SectionCard>
    );
  }

  return (
    <VStack space="md" width="100%">
      <HStack bg="$backgroundLight50" borderRadius={50} p={4} gap={4} alignItems="center" alignSelf="flex-start">
        {TABS.map(item => (
          <Box key={item.key} flexShrink={0}>
            <TabButton
              tab={item}
              isActive={tab === item.key}
              onPress={key => setTab(key as 'snapshot' | 'graphs')}
              variant="ButtonTab"
            />
          </Box>
        ))}
      </HStack>

      {tab === 'snapshot' && (
        <VStack space="md" width="100%">
          {topic.cardGroups?.length ? (
            topic.cardGroups.map(group => (
              <SectionCard key={group.id} title={group.title}>
                <CardGrid cards={group.cards} />
              </SectionCard>
            ))
          ) : (
            <CardGrid cards={topic.cards} />
          )}
          {!!topic.reasonBreakdown && (
            <SectionCard title={topic.reasonBreakdown.title}>
              <HStack {...styles.grid}>
                {topic.reasonBreakdown.items.map(item => (
                  <HStack
                    key={item.label}
                    flexBasis="45%"
                    flexGrow={1}
                    minWidth={260}
                    alignItems="center"
                    justifyContent="space-between"
                    bg="$backgroundLight50"
                    borderWidth={1}
                    borderColor="$borderColor"
                    borderRadius="$lg"
                    px="$3"
                    py="$3"
                  >
                    <HStack space="sm" alignItems="center" flex={1}>
                      <Box width={10} height={10} borderRadius="$full" bg={item.color as any} />
                      <Text {...styles.cell}>{item.label}</Text>
                    </HStack>
                    <VStack alignItems="flex-end" space="xs">
                      <Text {...styles.cell}>{item.count}</Text>
                      <Box bg="#6B7280" borderRadius="$md" px="$2" py={2}>
                        <Text fontSize={11} color="#FFFFFF">
                          {item.percent}%
                        </Text>
                      </Box>
                    </VStack>
                  </HStack>
                ))}
              </HStack>
            </SectionCard>
          )}
          {!!topic.insights?.length && <KeyInsights title={topic.insightsTitle} items={topic.insights} tones={topic.insightTones} colors={topic.insightColors} />}
        </VStack>
      )}

      {tab === 'graphs' && topic.sections?.length ? (
        <VStack space="md" width="100%">
          {topic.sections.map(section => (
            <React.Fragment key={section.id}>
              {!!section.groupLabel && (
                <Box bg={(section.groupTint || '$backgroundLight50') as any} borderRadius="$lg" borderWidth={1} borderColor="$borderColor" px="$4" py="$3">
                  <Text fontSize="$sm" fontWeight="$medium" color={(section.groupColor || '$textForeground') as any}>
                    {section.groupLabel}
                  </Text>
                </Box>
              )}
            {section.trend ? <TrendSection section={section} /> : (
            <SectionCard title={section.title} subtitle={section.subtitle}>
              {!!section.cards?.length && <CardGrid cards={section.cards} />}
              {(section.charts ?? (section.chart ? [section.chart] : [])).map((chart, _, all) => (
                <VStack key={chart.id} space="sm">
                  {(!!section.cards?.length || all.length > 1) && <Text {...styles.rowValue}>{chart.title}</Text>}
                  {!!chart.subtitle && <Text {...styles.mutedText}>{chart.subtitle}</Text>}
                  {renderChart(chart)}
                </VStack>
              ))}
              {!!section.summary?.length && (
                <HStack
                  bg={(section.tint || '$backgroundLight50') as any}
                  borderRadius="$lg"
                  borderWidth={1}
                  borderColor="$borderColor"
                  py="$3"
                  justifyContent="space-around"
                  flexWrap="wrap"
                  gap="$3"
                >
                  {section.summary.map(item => (
                    <VStack key={item.label} alignItems="center">
                      <Text {...styles.mutedText}>{item.label}</Text>
                      <Text fontSize="$xl" fontWeight="$semibold" color={(item.color || '$textForeground') as any}>
                        {item.value}
                      </Text>
                    </VStack>
                  ))}
                </HStack>
              )}
            </SectionCard>
            )}
            </React.Fragment>
          ))}
        </VStack>
      ) : null}

      {tab === 'graphs' && !topic.sections?.length &&
        (topic.charts.length ? (
          <HStack {...styles.grid}>
            {topic.charts.map(chart => (
              <SectionCard key={chart.id} title={chart.title} half={chart.type === 'breakdown'}>
                {renderChart(chart)}
              </SectionCard>
            ))}
          </HStack>
        ) : (
          <Text {...styles.emptyText}>No graphs are available for this topic yet.</Text>
        ))}
    </VStack>
  );
};

export default TopicView;
