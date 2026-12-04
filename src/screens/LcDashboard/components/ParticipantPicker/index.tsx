import React, { useCallback, useRef } from 'react';
import { Box, HStack, Text } from '@ui';
import PaginatedSelect from '@components/PaginatedSelect';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth } from '@contexts/AuthContext';
import type { PaginatedSelectFetchParams, PaginatedSelectFetchResult } from '@constants/USER_MANAGEMENT';
import { fetchAllParticipants } from './fetchAllParticipants';

export interface PickedParticipant {
  userId: string;
  name: string;
  nationalId?: string;
  site?: string;
}

interface ParticipantPickerProps {
  value: PickedParticipant | null;
  onSelect: (participant: PickedParticipant) => void;
  /** Limits the list to one participant status, e.g. STATUS.IN_PROGRESS. Lists everyone if omitted. */
  status?: string;
  /** Shown at the right end of the row. */
  rightSlot?: React.ReactNode;
  /** Text before the dropdown. Defaults to the outcome indicators wording. */
  label?: string;
}

const PAGE_SIZE = 20;

const ParticipantPicker: React.FC<ParticipantPickerProps> = ({ value, onSelect, status, rightSlot, label }) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const cacheRef = useRef<{ key: string; list: Promise<PickedParticipant[]> } | null>(null);

  // The participants API pages before it sorts, so an alphabetical list needs the full set here.
  // It is loaded once per mount, then searched and handed to the popup one page at a time.
  const fetchPage = useCallback(
    async ({ page, limit, search }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
      if (!user?.id) return { data: [], total: 0 };
      const key = `${user.id}:${status || ''}`;
      if (cacheRef.current?.key !== key) {
        const list = fetchAllParticipants(String(user.id), status);
        list.catch(() => {
          cacheRef.current = null;
        });
        cacheRef.current = { key, list };
      }
      const all = await cacheRef.current.list;
      const term = (search || '').trim().toLowerCase();
      const matches = term
        ? all.filter(p => p.name.toLowerCase().includes(term) || p.userId.includes(term))
        : all;
      const start = (page - 1) * limit;
      return {
        data: matches.slice(start, start + limit).map(p => ({
          value: p.userId,
          label: p.name,
          name: p.name,
          detailText: [
            `ID: ${p.userId}`,
            `${t('lc.dashboard.outcomes.nationalId')}: ${p.nationalId || '-'}`,
            `${t('lc.dashboard.outcomes.site')}: ${p.site || '-'}`,
          ].join('  |  '),
        })),
        total: matches.length,
      };
    },
    [user?.id, status, t],
  );

  return (
    <HStack space="sm" alignItems="center" flexWrap="wrap" width="100%">
      <Text fontSize="$sm" color="$textMutedForeground">
        {label ?? t('lc.dashboard.outcomes.viewingDataFor')}
      </Text>
      <Box flex={1} minWidth={220} maxWidth={350}>
        <PaginatedSelect
          fetchFn={fetchPage}
          value={value?.userId}
          displayValue={value ? `${value.name} (ID: ${value.userId})` : undefined}
          onChange={(userId, _label, item) => onSelect({ userId, name: item.name })}
          placeholder={t('lc.dashboard.outcomes.selectParticipant')}
          modalTitle={t('lc.dashboard.outcomes.selectParticipant')}
          pageSize={PAGE_SIZE}
        />
      </Box>
      {rightSlot ? <Box ml="auto">{rightSlot}</Box> : null}
    </HStack>
  );
};

export default ParticipantPicker;
