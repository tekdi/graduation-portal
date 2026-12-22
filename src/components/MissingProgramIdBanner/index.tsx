import React from 'react';
import { Box, HStack, Text } from '@ui';
import LucideIcon from '@components/ui/LucideIcon';

import { getGlobalProgramId } from '@utils/programId';

/**
 * The program id is REQUIRED for the program screens to function. Render this at the top of every
 * screen that depends on it so a misconfigured environment is visible instead of silently empty.
 */
const MissingProgramIdBanner = () => {
  if (getGlobalProgramId()) return null;

  return (
    <Box bg="$error100" borderWidth={1} borderColor="$error300" borderRadius="$md" px="$4" py="$3" width="100%">
      <HStack space="sm" alignItems="center">
        <LucideIcon name="AlertTriangle" size={16} color="#c10007" />
        <Text color="$error700" fontSize="$sm" flex={1}>
          GLOBAL_LC_PROGRAM_ID is not defined in the environment variables. It is required for this
          screen to work — please contact your administrator.
        </Text>
      </HStack>
    </Box>
  );
};

export default MissingProgramIdBanner;
