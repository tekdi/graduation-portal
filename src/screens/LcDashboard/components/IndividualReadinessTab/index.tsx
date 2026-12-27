import React, { useCallback, useEffect, useState } from 'react';
import { Box, HStack, VStack, Text, Pressable, LucideIcon } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import logger from '@utils/logger';
import { STATUS } from '@constants/app.constant';
import type { LcDashboardFilters } from '../DashboardFilters';
import ParticipantPicker, { type PickedParticipant } from '../ParticipantPicker';
import IndividualGraduationReadiness from '../GraduationCriteriaTab/IndividualGraduationReadiness';
import { fetchGraduationReadiness } from '../../../../services/bracReporting/bracReportingService';
import type { GraduationReadinessResponse } from '../../utils/graduationTypes';

interface IndividualReadinessTabProps {
  filters: LcDashboardFilters;
  scoped?: boolean;
}

const IndividualReadinessTab: React.FC<IndividualReadinessTabProps> = ({ filters, scoped = false }) => {
  const { t } = useLanguage();

  const [participant, setParticipant] = useState<PickedParticipant | null>(null);
  const [readiness, setReadiness] = useState<GraduationReadinessResponse | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [showJourney, setShowJourney] = useState(false);
  const [readinessError, setReadinessError] = useState<string | null>(null);

  const loadReadiness = useCallback(
    async (participantId: string) => {
      setReadinessLoading(true);
      setReadinessError(null);
      try {
        const result = await fetchGraduationReadiness(participantId);
        setReadiness(result);
      } catch (err: any) {
        logger.error('Failed to fetch graduation readiness', err);
        setReadinessError(err?.message || t('lc.dashboard.graduation.fetchReadinessError'));
        setReadiness(null);
      } finally {
        setReadinessLoading(false);
      }
    },
    [t],
  );

  // A participant outside the new gender / pathway filter drops out of the view.
  useEffect(() => {
    setParticipant(null);
    setReadiness(null);
  }, [filters.gender, filters.pathway, filters.provinceId, filters.siteId, filters.coachId, filters.dateFrom, filters.dateTo, filters.programFrom, filters.programTo]);

  useEffect(() => {
    if (participant) {
      setShowJourney(false);
      loadReadiness(participant.userId);
    }
  }, [participant, loadReadiness]);

  return (
    <VStack space="md" width="100%">
      <Text fontSize="$md" fontWeight="$semibold" color="$textForeground">
        {t('lc.dashboard.graduation.individualReadiness')}
      </Text>

      <Box bg="$white" borderRadius="$lg" borderWidth={1} borderColor="$borderColor" p="$3">
        <ParticipantPicker
          value={participant}
          onSelect={setParticipant}
          status={STATUS.IN_PROGRESS}
          gender={filters.gender}
          pathway={filters.pathway}
          scope={scoped ? filters : undefined}
          label={t('lc.dashboard.graduation.viewingIndividualReadinessFor')}
          rightSlot={
            readiness?.data && !readinessLoading ? (
              <Pressable onPress={() => setShowJourney(prev => !prev)} accessibilityRole="button">
                <HStack space="xs" alignItems="center">
                  <Text fontSize="$xs" color="$primary600">
                    {t(showJourney ? 'graduationJourney.hide' : 'graduationJourney.show')}
                  </Text>
                  <LucideIcon name={showJourney ? 'ChevronUp' : 'ChevronDown'} size={12} color="$primary600" />
                </HStack>
              </Pressable>
            ) : null
          }
        />
      </Box>

      {!participant ? (
        <Box
          p="$8"
          bg="$white"
          borderRadius="$xl"
          borderWidth={1}
          borderColor="$borderColor"
          alignItems="center"
          justifyContent="center"
          minHeight={160}
        >
          <LucideIcon name="ListChecks" size={28} color="#94A3B8" />
          <Text fontSize="$sm" color="$textMutedForeground" mt="$2">
            {t('lc.dashboard.graduation.emptyState')}
          </Text>
        </Box>
      ) : readinessLoading ? (
        <Box p="$8" bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" alignItems="center">
          <Text fontSize="$sm" color="$textMutedForeground">
            {t('common.loading')}
          </Text>
        </Box>
      ) : readinessError ? (
        <Box bg="$error50" borderRadius="$md" p="$3">
          <Text fontSize="$sm" color="$error700">
            {readinessError}
          </Text>
        </Box>
      ) : readiness?.data ? (
        <IndividualGraduationReadiness data={readiness.data} showJourney={showJourney} />
      ) : null}
    </VStack>
  );
};

export default IndividualReadinessTab;
