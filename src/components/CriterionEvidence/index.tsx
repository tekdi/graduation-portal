import React, { useState } from 'react';
import { Box, HStack, VStack, Text, Pressable, LucideIcon } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import type { CriterionEvidenceData } from './types';

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const RESULT_ICONS = {
  pass: { name: 'Check', color: '#16a34a' },
  fail: { name: 'X', color: '#dc2626' },
  none: { name: 'Minus', color: '#94a3b8' },
} as const;

/** Expandable "Why this status" panel: the rule applied and the answers behind it. */
const CriterionEvidence = ({ evidence }: { evidence?: CriterionEvidenceData }) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  if (!evidence) return null;

  const { rule, summary, score, breakdown, dataPoints, programMonth, programStart, programStartSource } = evidence;

  return (
    <VStack space="xs" width="100%">
      <Pressable onPress={() => setOpen(prev => !prev)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <HStack space="xs" alignItems="center">
          <LucideIcon name={open ? 'ChevronUp' : 'ChevronDown'} size={14} color="$primary600" />
          <Text fontSize="$xs" fontWeight="$semibold" color="$primary600">
            {t('graduationEvidence.why')}
          </Text>
        </HStack>
      </Pressable>

      {open ? (
        <VStack space="sm" bg="$backgroundLight50" borderRadius="$md" p="$3">
          <Text fontSize="$xs" color="$textForeground">
            {summary}
          </Text>
          {rule ? (
            <Text fontSize="$xs" color="$textMutedForeground">
              {`${t('graduationEvidence.rule')}: ${rule}`}
            </Text>
          ) : null}
          {programMonth && programStart ? (
            <Text fontSize="$xs" color="$textMutedForeground">
              {t(
                programStartSource === 'assigned_to_coach'
                  ? 'graduationEvidence.monthSinceAssignment'
                  : 'graduationEvidence.monthSinceEnrolment',
                { month: programMonth, date: formatDate(programStart) },
              )}
            </Text>
          ) : null}
          {score ? (
            <Text fontSize="$xs" fontWeight="$semibold" color="$textForeground">
              {t('graduationEvidence.score', { value: score.value, minimum: score.minimum, form: score.form })}
            </Text>
          ) : null}

          {breakdown?.map(item => (
            <HStack key={item.key} space="sm" justifyContent="space-between" alignItems="flex-start">
              <VStack flex={1}>
                <Text fontSize="$xs" color="$textForeground">
                  {item.question}
                </Text>
                <Text fontSize={10} color="$textMutedForeground">
                  {item.answer}
                </Text>
              </VStack>
              <Text fontSize="$xs" fontWeight="$semibold" color="$textForeground">
                {t('graduationEvidence.points', { points: item.points })}
              </Text>
            </HStack>
          ))}

          {dataPoints?.map((point, index) => {
            const icon = RESULT_ICONS[point.passed === null ? 'none' : point.passed ? 'pass' : 'fail'];
            return (
              <HStack key={`${point.date}-${index}`} space="sm" alignItems="center">
                <LucideIcon name={icon.name} size={14} color={icon.color} />
                <Box width={170}>
                  <Text fontSize={10} color="$textMutedForeground">
                    {`${formatDate(point.date)} · ${t(`graduationEvidence.forms.${point.form}`)}`}
                  </Text>
                </Box>
                <Text fontSize="$xs" color="$textForeground" flex={1}>
                  {point.answer}
                </Text>
              </HStack>
            );
          })}
        </VStack>
      ) : null}
    </VStack>
  );
};

export default CriterionEvidence;
