import React from 'react';
import { Box, HStack, Select, Text, VStack } from '@ui';
import ParticipantPicker from '../../LcDashboard/components/ParticipantPicker';
import type { LcDashboardOverviewFilters } from '../../../services/bracReporting/bracReportingService';
import { formatLabel } from '../utils/format';
import { participantsReportStyles as styles } from '../Styles';

const PATHWAYS = [
  { label: 'Employment', value: 'employment' },
  { label: 'Entrepreneurship', value: 'entrepreneurship' },
];

const Label = ({ children }: { children: string }) => (
  <Text fontSize="$sm" fontWeight="$semibold" color="$textForeground" mb="$2">
    {children} <Text color="$error600">*</Text>
  </Text>
);

/** Step 1 of the individual outcome view: pick a pathway, then one of its participants. */
export const IndividualPicker = ({
  pathway,
  scope,
  onPathway,
  onParticipant,
}: {
  pathway: string;
  scope: LcDashboardOverviewFilters;
  onPathway: (value: string) => void;
  onParticipant: (id: string, name: string) => void;
}) => (
  <VStack space="md" width="100%">
    <VStack mt={24}>
      <Text {...styles.pageTitle} fontSize={16} fontWeight="$normal">
        Select Participant Filters
      </Text>
      <Text {...styles.mutedText}>
        Select both Pathway and Participant to view individual outcome indicators
      </Text>
    </VStack>
    <Box bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" p="$5">
      <Text fontSize="$md" color="$textForeground" mb="$4">
        Required Filters
      </Text>
      <HStack gap="$6" flexWrap="wrap">
        <Box flex={1} minWidth={240}>
          <Label>1. Pathway</Label>
          <Select
            options={PATHWAYS}
            value={pathway}
            onChange={onPathway}
            placeholder="Select a pathway"
          />
        </Box>
        <Box flex={1} minWidth={240}>
          <Label>2. Select Participant</Label>
          {pathway ? (
            <ParticipantPicker
              key={pathway}
              value={null}
              label=""
              pathway={pathway}
              scope={scope}
              onSelect={picked => onParticipant(picked.userId, picked.name)}
            />
          ) : (
            <Select options={[]} value="" onChange={() => {}} placeholder="Select pathway first" disabled />
          )}
        </Box>
      </HStack>
    </Box>
    <Box bg="$white" borderRadius="$xl" borderWidth={1} borderColor="$borderColor" p="$10">
      <Text {...styles.emptyText}>Please select both Pathway and Participant to continue</Text>
      <Text {...styles.mutedText} textAlign="center">
        {pathway ? 'Now select a participant' : 'Start by selecting a pathway'}
      </Text>
    </Box>
  </VStack>
);

/** "Selected Participant" strip shown above the topic grid and topic screens. */
export const IndividualBar = ({
  participant,
  scope,
  onChange,
}: {
  participant: { id: string; name: string; pathway: string | null };
  scope: LcDashboardOverviewFilters;
  onChange: (id: string, name: string) => void;
}) => (
  <HStack
    bg="$white"
    borderRadius="$xl"
    borderWidth={1}
    borderColor="$borderColor"
    p="$5"
    alignItems="center"
    justifyContent="space-between"
    flexWrap="wrap"
    gap="$3"
  >
    <Box flex={1} minWidth={280}>
      <ParticipantPicker
        value={{ userId: participant.id, name: participant.name }}
        label="Selected Participant:"
        pathway={participant.pathway || undefined}
        scope={scope}
        onSelect={picked => onChange(picked.userId, picked.name)}
      />
    </Box>
    {participant.pathway ? (
      <Box bg="$backgroundLight600" borderRadius="$md" px="$2" py="$1">
        <Text fontSize="$xs" fontWeight="$semibold" color="$white">
          Pathway: {formatLabel(participant.pathway)}
        </Text>
      </Box>
    ) : null}
  </HStack>
);
