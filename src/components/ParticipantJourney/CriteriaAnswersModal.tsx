import React, { useCallback, useEffect, useState } from 'react';
import { Box, HStack, VStack, Text, Pressable, LucideIcon, Modal } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import logger from '@utils/logger';
import { fetchGraduationAnswers } from '../../services/bracReporting/bracReportingService';
import { formatDate } from './formatDate';
import type { CriteriaAnswers, CriteriaFormType } from './types';

interface CriteriaAnswersModalProps {
  participantId: string;
  formType: CriteriaFormType | null;
  title: string;
  onClose: () => void;
}

/** The answers to the graduation criteria questions, one collapsible section per submission. */
const CriteriaAnswersModal = ({ participantId, formType, title, onClose }: CriteriaAnswersModalProps) => {
  const { t } = useLanguage();
  const [data, setData] = useState<CriteriaAnswers | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!formType) return undefined;
    let current = true;
    setData(null);
    setFailed(false);
    fetchGraduationAnswers(participantId, formType)
      .then(result => {
        if (!current) return;
        setData(result);
        setOpenId(result.submissions[0]?.id ?? null);
      })
      .catch(error => {
        logger.error('Failed to fetch graduation answers', error);
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [participantId, formType, attempt]);

  const retry = useCallback(() => setAttempt(prev => prev + 1), []);

  return (
    <Modal isOpen={!!formType} onClose={onClose} size="lg" headerTitle={title} maxWidth={720}>
      {failed ? (
        <Pressable onPress={retry} accessibilityRole="button">
          <Text fontSize="$sm" color="$error700">
            {t('graduationJourney.answersError')}
          </Text>
        </Pressable>
      ) : !data ? (
        <Text fontSize="$sm" color="$textMutedForeground">
          {t('common.loading')}
        </Text>
      ) : (
        <VStack space="sm" width="100%">
          {data.submissions.map(submission => {
            const open = submission.id === openId;
            return (
              <Box key={submission.id} borderWidth={1} borderColor="$borderColor" borderRadius="$lg">
                <Pressable
                  onPress={() => setOpenId(open ? null : submission.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                >
                  <HStack p="$3" space="sm" justifyContent="space-between" alignItems="center">
                    <VStack flex={1}>
                      <Text fontSize="$sm" fontWeight="$semibold" color="$textForeground">
                        {formatDate(submission.visitDate)}
                      </Text>
                      <Text fontSize="$xs" color="$textMutedForeground">
                        {t('graduationJourney.submittedOn', { date: formatDate(submission.submittedAt) })}
                      </Text>
                      {!submission.usedInCalculation ? (
                        <Text fontSize="$xs" color="$warningIconColor">
                          {t('graduationJourney.notCounted')}
                        </Text>
                      ) : null}
                    </VStack>
                    <LucideIcon name={open ? 'ChevronUp' : 'ChevronDown'} size={16} color="$textMutedForeground" />
                  </HStack>
                </Pressable>

                {open ? (
                  <VStack space="md" px="$3" pb="$3">
                    {submission.criteria.map(criterion => (
                      <VStack key={criterion.key} space="xs">
                        <Text fontSize="$sm" fontWeight="$semibold" color="$primary600">
                          {criterion.name}
                        </Text>
                        {criterion.answers.map(item => (
                          <HStack
                            key={item.key}
                            space="sm"
                            alignItems="flex-start"
                            borderBottomWidth={1}
                            borderColor="$borderLight100"
                            pb="$1"
                          >
                            <Text fontSize="$xs" color="$textForeground" flex={3}>
                              {item.code ? `${item.code}. ${item.question}` : item.question}
                            </Text>
                            <Text
                              fontSize="$xs"
                              flex={2}
                              fontWeight={item.answer ? '$semibold' : '$normal'}
                              color={item.answer ? '$textForeground' : '$textMutedForeground'}
                            >
                              {item.answer || t('graduationJourney.notAnswered')}
                            </Text>
                          </HStack>
                        ))}
                      </VStack>
                    ))}
                  </VStack>
                ) : null}
              </Box>
            );
          })}
        </VStack>
      )}
    </Modal>
  );
};

export default CriteriaAnswersModal;
