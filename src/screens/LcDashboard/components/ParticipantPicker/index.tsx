import React, { useCallback, useRef } from 'react';
import { Box, HStack, Text } from '@ui';
import PaginatedSelect from '@components/PaginatedSelect';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth } from '@contexts/AuthContext';
import type { PaginatedSelectFetchParams, PaginatedSelectFetchResult } from '@constants/USER_MANAGEMENT';
import { fetchAllParticipants } from './fetchAllParticipants';
import {
  fetchGraduationScopeParticipants,
  fetchLcParticipantIds,
  type LcDashboardOverviewFilters,
} from '../../../../services/bracReporting/bracReportingService';

export interface PickedParticipant {
  userId: string;
  name: string;
  nationalId?: string;
  site?: string;
  coach?: string;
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
  /** Narrow the list to participants of this gender / pathway (empty means all). */
  gender?: string;
  pathway?: string;
  /** Supervisor / admin view: list every participant in the caller's scope from the scoped API. */
  scope?: LcDashboardOverviewFilters;
}

const PAGE_SIZE = 20;

const ParticipantPicker: React.FC<ParticipantPickerProps> = ({ value, onSelect, status, rightSlot, label, gender, pathway, scope }) => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const cacheRef = useRef<{ key: string; list: Promise<PickedParticipant[]> } | null>(null);

  // The participants API pages before it sorts, so an alphabetical list needs the full set here.
  // It is loaded once per mount, then searched and handed to the popup one page at a time.
  const fetchPage = useCallback(
    async ({ page, limit, search }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
      if (!user?.id) return { data: [], total: 0 };
      const key = `${user.id}:${status || ''}:${gender || ''}:${pathway || ''}:${JSON.stringify(scope || {})}`;
      if (cacheRef.current?.key !== key) {
        const list = (async () => {
          if (scope) {
            const rows = await fetchGraduationScopeParticipants({ ...scope, gender, pathway });
            return rows.map(row => ({
              userId: row.id,
              name: row.name,
              site: row.site || '',
              coach: row.coach || '',
              nationalId: '',
            }));
          }
          const everyone = await fetchAllParticipants(String(user.id), status);
          if (!gender && !pathway) return everyone;
          const allowed = new Set(await fetchLcParticipantIds(user.id, { gender, pathway }));
          return everyone.filter(p => allowed.has(p.userId));
        })();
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
            ...(p.coach ? [`${t('lc.dashboard.filters.coach')}: ${p.coach}`] : []),
          ].join('  |  '),
        })),
        total: matches.length,
      };
    },
    [user?.id, status, gender, pathway, scope, t],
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
