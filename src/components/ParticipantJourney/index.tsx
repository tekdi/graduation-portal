import React, { useState } from 'react';
import { Box, HStack, VStack, Text, Pressable, LucideIcon } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import CriteriaAnswersModal from './CriteriaAnswersModal';
import { formatDate } from './formatDate';
import type { CriteriaFormType, ParticipantJourneyData } from './types';

interface Tile {
  key: string;
  value: string;
  detail?: string;
  /** Set when the tile opens the answers of that form. */
  formType?: CriteriaFormType;
}

interface ParticipantJourneyProps {
  participantId: string;
  journey?: ParticipantJourneyData;
}

/** Programme milestones of one participant; form tiles open the answers behind the criteria. */
const ParticipantJourney = ({ participantId, journey }: ParticipantJourneyProps) => {
  const { t } = useLanguage();
  const [selected, setSelected] = useState<{ formType: CriteriaFormType; title: string } | null>(null);
  if (!journey) return null;

  const notYet = t('graduationJourney.notYet');
  const dateOr = (value: string | null) => formatDate(value) || notYet;
  const lastSubmitted = (value: string | null) =>
    value ? t('graduationJourney.lastOn', { date: formatDate(value) }) : undefined;

  const { householdProfile, logVisits, individualVisits, midlines, endlines } = journey;
  const tiles: Tile[] = [
    { key: 'assigned', value: dateOr(journey.assignedAt) },
    {
      key: 'householdProfile',
      value: dateOr(householdProfile.collectedAt),
      detail: householdProfile.count ? t('graduationJourney.dateOfCollection') : undefined,
      formType: householdProfile.count ? 'household_profiling' : undefined,
    },
    { key: 'onboarded', value: dateOr(journey.onboardedAt) },
    { key: 'logVisits', value: String(logVisits.count), detail: lastSubmitted(logVisits.lastSubmittedAt) },
    ...(
      [
        ['individualVisits', individualVisits, 'home_visit'],
        ['midlines', midlines, 'midline'],
        ['endlines', endlines, 'endline'],
      ] as const
    ).map(([key, milestone, formType]) => ({
      key,
      value: String(milestone.count),
      detail: lastSubmitted(milestone.lastSubmittedAt),
      formType: milestone.count ? formType : undefined,
    })),
  ];

  return (
    <Box bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" p="$4" width="100%">
      <Text fontSize="$md" fontWeight="$semibold" color="$textForeground" mb="$3">
        {t('graduationJourney.title')}
      </Text>
      <HStack flexWrap="wrap" gap="$2">
        {tiles.map(tile => {
          const label = t(`graduationJourney.tiles.${tile.key}`);
          const content = (
            <VStack
              flex={1}
              p="$3"
              space="xs"
              borderWidth={1}
              borderRadius="$lg"
              borderColor={tile.formType ? '$primary600' : '$borderColor'}
            >
              <Text fontSize="$xs" color="$textMutedForeground">
                {label}
              </Text>
              <Text fontSize="$md" fontWeight="$bold" color="$textForeground">
                {tile.value}
              </Text>
              {tile.detail ? (
                <Text fontSize={10} color="$textMutedForeground">
                  {tile.detail}
                </Text>
              ) : null}
              {tile.formType ? (
                <HStack space="xs" alignItems="center">
                  <Text fontSize="$xs" fontWeight="$semibold" color="$primary600">
                    {t('graduationJourney.viewAnswers')}
                  </Text>
                  <LucideIcon name="ChevronRight" size={12} color="$primary600" />
                </HStack>
              ) : null}
            </VStack>
          );
          const { formType } = tile;
          return (
            <Box key={tile.key} flexGrow={1} flexBasis={150} minWidth={150}>
              {formType ? (
                <Pressable
                  flex={1}
                  onPress={() => setSelected({ formType, title: label })}
                  accessibilityRole="button"
                >
                  {content}
                </Pressable>
              ) : (
                content
              )}
            </Box>
          );
        })}
      </HStack>

      <CriteriaAnswersModal
        participantId={participantId}
        formType={selected?.formType ?? null}
        title={selected?.title ?? ''}
        onClose={() => setSelected(null)}
      />
    </Box>
  );
};

export default ParticipantJourney;
