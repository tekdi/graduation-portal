import React, { useCallback, useEffect, useState } from 'react';
import { VStack, HStack, Text, Box, Container, ScrollView } from '@ui';
import TitleHeader from '@components/TitleHeader';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth } from '@contexts/AuthContext';
import logger from '@utils/logger';
import OverviewCards from './components/OverviewCards';
import TasksOverviewCard from './components/TasksOverviewCard';
import EnrollmentStatusCard from './components/EnrollmentStatusCard';
import PerformanceActivityReport from './components/PerformanceActivityReport';
import DashboardFilters, {
  DEFAULT_LC_FILTERS,
  type LcDashboardFilters,
} from './components/DashboardFilters';
import FilterSummary from './components/DashboardFilters/FilterSummary';
import DashboardTabs, {
  type LcDashboardTabKey,
} from './components/DashboardTabs';
import OutcomesTab from './components/OutcomesTab';
import GraduationCriteriaTab from './components/GraduationCriteriaTab';
import {
  extractLcDashboardMetrics,
  type LcDashboardOverviewResponse,
} from './utils/reportingMetrics';
import { fetchLcDashboardOverview } from '../../services/bracReporting/bracReportingService';

interface LcDashboardScreenProps {
  /** Supervisor / admin / report manager view over every coach in their scope. */
  scoped?: boolean;
}

const LcDashboardScreen = ({ scoped = false }: LcDashboardScreenProps) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [response, setResponse] = useState<LcDashboardOverviewResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] =
    useState<LcDashboardFilters>(DEFAULT_LC_FILTERS);
  const [activeTab, setActiveTab] = useState<LcDashboardTabKey>('overview');

  // A coach asks for their own data; the scoped Coach page leaves it to the caller's role and filters.
  const coachId = scoped ? undefined : user?.id;

  const loadData = useCallback(async () => {
    if (!scoped && !coachId) {
      setError(t('lc.dashboard.missingCoachId'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchLcDashboardOverview(coachId, filters);
      setResponse(result);
    } catch (err: any) {
      logger.error('Failed to fetch BRAC reporting data', err);
      setError(err?.message || t('lc.dashboard.fetchError'));
    } finally {
      setLoading(false);
    }
  }, [coachId, scoped, filters, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const metrics = extractLcDashboardMetrics(response?.data);

  const body = (
    <VStack space="md" width="100%">
      <TitleHeader
        title={
          scoped ? 'lc.dashboard.coachDashboardTitle' : 'lc.dashboard.title'
        }
        description={
          scoped
            ? 'lc.dashboard.coachDashboardSubtitle'
            : 'lc.dashboard.subtitle'
        }
      />

      <DashboardFilters
        filters={filters}
        onChange={changes => setFilters(prev => ({ ...prev, ...changes }))}
        showScope={scoped}
      />

      {/* The scoped Coach page is Overview only: Outcomes is per participant and
          Graduation Criteria lives in the Participants Report. */}
      {!scoped && (
        <DashboardTabs activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      {activeTab === 'overview' && (
        <VStack space="lg">
          <FilterSummary
            subject={t('lc.dashboard.tabs.overview')}
            filters={filters}
            usesTimeWindow
          />
          {loading && !response ? (
            <Text fontSize="$sm" color="$textMutedForeground">
              {t('common.loading')}
            </Text>
          ) : null}

          {error ? (
            <Box bg="$error50" borderRadius="$md" p="$3">
              <Text fontSize="$sm" color="$error700">
                {error}
              </Text>
            </Box>
          ) : null}

          <OverviewCards metrics={metrics} />

          <HStack flexWrap="wrap" gap="$4">
            <TasksOverviewCard
              totalTasks={response?.data?.idpTasks?.totalTasks}
              completedTasks={response?.data?.idpTasks?.completedTasks}
            />
            <EnrollmentStatusCard data={response?.data} />
          </HStack>

          <PerformanceActivityReport data={response?.data} />
        </VStack>
      )}

      {activeTab === 'outcomes' && <OutcomesTab filters={filters} />}

      {activeTab === 'graduationCriteria' && (
        <GraduationCriteriaTab filters={filters} scoped={scoped} />
      )}
    </VStack>
  );

  // The admin layout already pads the page; a coach's own dashboard has none, so it
  // gets the same page shell as the coach's participants screen.
  if (scoped) return body;
  return (
    <Box flex={1}>
      <ScrollView flex={1} bg="$accent100" p="$4">
        <Container>{body}</Container>
      </ScrollView>
    </Box>
  );
};

export default LcDashboardScreen;
