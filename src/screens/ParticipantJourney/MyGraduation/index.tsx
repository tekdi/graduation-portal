import React, { useCallback, useEffect, useState } from 'react';
import { Box, VStack, HStack, Text, Heading, Pressable } from '@gluestack-ui/themed';
import { Container, LucideIcon } from '@ui';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth } from '@contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { theme } from '@config/theme';
import logger from '@utils/logger';
import { myGraduationStyles } from './Styles';
import { isWeb } from '@utils/platform';
import IndividualGraduationReadiness from '../../LcDashboard/components/GraduationCriteriaTab/IndividualGraduationReadiness';
import type { GraduationReadinessData } from '../../LcDashboard/utils/graduationTypes';
import { fetchGraduationReadiness } from '../../../services/bracReporting/bracReportingService';

const MyGraduationScreen: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation();
  const participantId = user?.id;
  const [isBackHovered, setIsBackHovered] = useState(false);
  const [readiness, setReadiness] = useState<GraduationReadinessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showJourney, setShowJourney] = useState(false);

  const loadReadiness = useCallback(async () => {
    if (!participantId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await fetchGraduationReadiness(participantId);
      setReadiness(result?.data ?? null);
    } catch (err: any) {
      logger.error('Failed to fetch graduation readiness', err);
      setError(err?.message || t('lc.dashboard.graduation.fetchReadinessError'));
      setReadiness(null);
    } finally {
      setLoading(false);
    }
  }, [participantId, t]);

  useEffect(() => {
    loadReadiness();
  }, [loadReadiness]);

  const handleBackToHome = () => {
    // @ts-ignore
    navigation.navigate('participant-portal');
  };

  return (
    <Box {...myGraduationStyles.page}>
      <Box {...myGraduationStyles.topHeaderBar}>
        <Container {...myGraduationStyles.headerContainer}>
          <HStack {...myGraduationStyles.headerTitleRow}>
            <Pressable
              {...myGraduationStyles.backPressable}
              {...(isWeb && {
                onHoverIn: () => setIsBackHovered(true),
                onHoverOut: () => setIsBackHovered(false),
              })}
              onPress={handleBackToHome}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
            >
              <Box
                {...myGraduationStyles.backIconBox}
                {...(isBackHovered ? myGraduationStyles.backIconBoxHover : {})}
              >
                <LucideIcon
                  name="ArrowLeft"
                  size={18}
                  color={isBackHovered ? theme.tokens.colors.primary500 : '$textDark900'}
                  strokeWidth={1.5}
                />
              </Box>
            </Pressable>
            <Heading {...myGraduationStyles.title}>
              {t('participantJourney.cards.graduation', 'My Graduation')}
            </Heading>
          </HStack>
        </Container>
      </Box>

      <Box {...myGraduationStyles.contentArea}>
        <Container {...myGraduationStyles.container}>
          <VStack {...myGraduationStyles.content}>
            {loading ? (
              <Box {...myGraduationStyles.messageCard}>
                <Text {...myGraduationStyles.messageText}>{t('common.loading')}</Text>
              </Box>
            ) : error ? (
              <Box {...myGraduationStyles.errorCard}>
                <Text {...myGraduationStyles.errorText}>{error}</Text>
              </Box>
            ) : readiness ? (
              <>
                <Pressable
                  {...myGraduationStyles.journeyToggle}
                  onPress={() => setShowJourney(prev => !prev)}
                  accessibilityRole="button"
                >
                  <HStack {...myGraduationStyles.journeyToggleRow}>
                    <Text {...myGraduationStyles.journeyToggleText}>
                      {t(showJourney ? 'graduationJourney.hide' : 'graduationJourney.show')}
                    </Text>
                    <LucideIcon
                      name={showJourney ? 'ChevronUp' : 'ChevronDown'}
                      size={12}
                      color={theme.tokens.colors.primary500}
                    />
                  </HStack>
                </Pressable>
                <IndividualGraduationReadiness data={readiness} showJourney={showJourney} />
              </>
            ) : null}
          </VStack>
        </Container>
      </Box>
    </Box>
  );
};

export default MyGraduationScreen;
