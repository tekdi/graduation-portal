/**
 * Participant Reassignment (Assign Users -> "Participant Reassign" tab)
 *  Step 1: pick the current Coach (LC) and tick the participants to move (selection survives paging / LC changes)
 *  Step 2: pick the destination Coach (supervisor first, for admins) and a reason, then confirm
 * One request moves the whole selection (each participant carries its own source coach).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { VStack, HStack, Text, Button, ButtonText, Card, Box, Checkbox, CheckboxIndicator, CheckboxIcon, CheckIcon, Input, InputField } from '@gluestack-ui/themed';
import { LucideIcon, Modal, Select, useAlert, Progress, ProgressFilledTrack, Tooltip, TooltipContent, TooltipText } from '@ui';
import DataTable from '@components/DataTable';
import PaginatedSelect from '@components/PaginatedSelect';
import type { ColumnDef } from '@app-types/components';
import type { PaginatedSelectFetchParams, PaginatedSelectFetchResult } from '@constants/USER_MANAGEMENT';
import { theme } from '@config/theme';
import { useLanguage } from '@contexts/LanguageContext';
import { useAuth, useIsTenantAdmin } from '@contexts/AuthContext';
import { getUsersList } from '../../../services/usersService';
import {
  getMappedLCsForSupervisor,
  getMappedParticipantsForLC,
  getSupervisorOptions,
  reassignParticipants,
} from '../../../services/assignUsersService';
import { AssignUsersStyles } from '../Styles';
import { StatusBadge } from '../../ParticipantsList/StatusBadge';
import { STATUS } from '@constants/app.constant';
import { REASSIGNMENT_REASONS, DEFAULT_REASON } from './constants';

declare const process: { env: { [key: string]: string | undefined } };

// Only participants still in onboarding / the programme can be moved
const MOVABLE_STATUSES = 'NOT_ONBOARDED,ONBOARDED,IN_PROGRESS';

type Row = {
  id: string;
  name: string;
  site: string;
  province: string;
  status: string;
  progress: number;
  sourceLcId: string;
  sourceLcName: string;
};
type Picked = { value: string; label: string };

// Full-width bar; the percentage is shown on hover
const ProgressCell: React.FC<{ progress: number }> = ({ progress }) => (
  <Tooltip
    placement="top"
    offset={6}
    trigger={(triggerProps: any) => (
      <HStack {...triggerProps} space="xs" alignItems="center" width="$full">
        <Progress value={progress} flex={1} size="sm" bg="$progressBarBackground">
          <ProgressFilledTrack bg="$progressBarFillColor" />
        </Progress>
      </HStack>
    )}
  >
    <TooltipContent>
      <TooltipText>{progress}%</TooltipText>
    </TooltipContent>
  </Tooltip>
);

const placeOf = (d: any) => d?.label || (typeof d === 'string' ? d : '');

const ParticipantReassign: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const isSupervisor = useIsTenantAdmin();
  // webpack DefinePlugin only replaces the literal `process.env.NAME`, so no optional chaining here
  const programId = process.env.GLOBAL_LC_PROGRAM_ID || '';
  const supervisorId = isSupervisor ? String((user as any)?.id || (user as any)?._id || '') : '';

  // Step 1
  const [fromLc, setFromLc] = useState<Picked | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [loading, setLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // id -> row, kept across pages and coach changes
  const [selected, setSelected] = useState<Map<string, Row>>(new Map());

  // Step 2
  const [supervisor, setSupervisor] = useState<Picked | null>(null);
  const [toLc, setToLc] = useState<Picked | null>(null);
  const [reason, setReason] = useState(DEFAULT_REASON);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const h = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(h);
  }, [search]);
  useEffect(() => setPage(1), [debouncedSearch, fromLc?.value, pageSize]);

  // ---- LC / supervisor pickers -------------------------------------------------------------------------------
  const lcOption = (lc: any) => {
    const name = lc.name || lc.userDetails?.name || '';
    const id = String(lc.userId || lc.id || '');
    return { label: name, labelKey: name, value: id, id, ...lc };
  };

  /** Coaches in scope: a supervisor's own team, or (admin) any coach / the chosen supervisor's team. */
  const fetchCoaches = useCallback(
    (forSupervisorId?: string) =>
      async ({ page: p, limit, search: q }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
        const owner = isSupervisor ? supervisorId : forSupervisorId;
        if (owner) {
          const res = await getMappedLCsForSupervisor({ userId: owner, programId, type: 'org_admin', page: p, limit, search: q || '' });
          const data = res?.result?.data || [];
          // the overall total is top-level (next to `result`); top-level `count` is only this page's size
          return { data: data.map(lcOption), total: res?.total ?? res?.result?.total ?? data.length };
        }
        const res: any = await getUsersList({ type: 'org_admin', role: 'org_admin', page: p, limit, search: q || '' } as any);
        const data = res?.result?.data || [];
        return {
          data: data.map((u: any) => ({ label: u.name || u.email || '', value: String(u.id), ...u })),
          total: res?.result?.count ?? res?.result?.total ?? data.length,
        };
      },
    [isSupervisor, supervisorId, programId]
  );

  const fetchFromCoaches = useMemo(() => fetchCoaches(undefined), [fetchCoaches]);
  // The coaches the selected participants are leaving cannot be the destination
  const sourceKey = useMemo(() => [...new Set([...selected.values()].map((r) => r.sourceLcId))].sort().join(','), [selected]);
  const fetchToCoaches = useMemo(() => {
    const exclude = new Set(sourceKey ? sourceKey.split(',') : []);
    const base = fetchCoaches(supervisor?.value);
    let excluded = 0; // running count over the loaded pages, so the list can reach its end
    return async (params: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
      const res = await base(params);
      const data = res.data.filter((lc: any) => !exclude.has(String(lc.value)));
      if (params.page === 1) excluded = 0;
      excluded += res.data.length - data.length;
      return { data, total: res.total - excluded };
    };
  }, [fetchCoaches, supervisor?.value, sourceKey]);
  useEffect(() => {
    if (toLc && sourceKey.split(',').includes(toLc.value)) setToLc(null);
  }, [sourceKey, toLc]);

  const fetchSupervisors = useCallback(
    async ({ page: p, limit, search: q }: PaginatedSelectFetchParams): Promise<PaginatedSelectFetchResult> => {
      return getSupervisorOptions({ page: p, limit, search: q });
    },
    []
  );

  // ---- participants of the chosen current coach -----------------------------------------------------------------
  const requestSeq = useRef(0);
  useEffect(() => {
    if (!fromLc || !programId) {
      setRows([]);
      setTotal(0);
      return;
    }
    const seq = ++requestSeq.current;
    setLoading(true);
    getMappedParticipantsForLC({ userId: fromLc.value, programId, type: 'user', page, limit: pageSize, search: debouncedSearch, status: MOVABLE_STATUSES })
      .then((res) => {
        if (seq !== requestSeq.current) return;
        const data: any[] = res?.result?.data || [];
        setRows(
          data
            .filter((p) => MOVABLE_STATUSES.split(',').includes(p.status))
            .map((p) => ({
              id: String(p.userId || p.userDetails?.id || ''),
              name: p.name || p.userDetails?.name || 'Unknown',
              site: placeOf(p.userDetails?.site) || placeOf(p.userDetails?.district) || '',
              province: placeOf(p.userDetails?.province),
              status: p.status || '',
              // programUsers/entities rows carry idpProgress at the top level (same as the Participants list)
              progress: Math.round(
                (p.idpProgress ?? p.programDetails?.idpProgress ?? p.metaInformation?.idpProgress)?.completionPercentage || 0
              ),
              sourceLcId: fromLc.value,
              sourceLcName: fromLc.label,
            }))
        );
        setTotal(res?.result?.total ?? res?.result?.count ?? res?.total ?? data.length);
      })
      .catch(() => {
        if (seq !== requestSeq.current) return;
        setRows([]);
        setTotal(0);
        showAlert('error', t('admin.assignUsers.participantReassign.loadFailed', 'Could not load participants'));
      })
      .finally(() => seq === requestSeq.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromLc?.value, page, pageSize, debouncedSearch, programId, reloadKey]);

  // ---- selection ----------------------------------------------------------------------------------------------
  const toggle = (list: Row[], checked: boolean) =>
    setSelected((prev) => {
      const next = new Map(prev);
      list.forEach((r) => (checked ? next.set(r.id, r) : next.delete(r.id)));
      return next;
    });
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const Tick = ({ checked, onPress }: { checked: boolean; onPress: () => void }) => (
    <Pressable onPress={onPress} hitSlop={8}>
      <Checkbox value="x" isChecked={checked} aria-label="select" pointerEvents="none" size="sm">
        <CheckboxIndicator>
          <CheckboxIcon as={CheckIcon} />
        </CheckboxIndicator>
      </Checkbox>
    </Pressable>
  );

  const columns: ColumnDef<Row>[] = [
    {
      key: 'select',
      label: '',
      width: 48,
      render: (r) => <Tick checked={selected.has(r.id)} onPress={() => toggle([r], !selected.has(r.id))} />,
    },
    {
      key: 'name',
      label: t('admin.assignUsers.participant', 'Participant'),
      flex: 2,
      render: (r) => (
        <VStack>
          <Text {...(AssignUsersStyles.tableRowDataText as any)}>{r.name}</Text>
          <Text size="xs" color={theme.tokens.colors.mutedForeground}>{r.id}</Text>
        </VStack>
      ),
    },
    {
      key: 'lc',
      label: t('admin.assignUsers.participantReassign.currentLc', 'Current Coach'),
      flex: 2,
      render: (r) => <Text {...(AssignUsersStyles.tableRowDataText as any)}>{r.sourceLcName}</Text>,
    },
    {
      key: 'place',
      label: t('admin.assignUsers.participantReassign.siteProvince', 'Site & Province'),
      flex: 2,
      render: (r) => (
        <Text {...(AssignUsersStyles.tableRowDataText as any)}>{[r.site, r.province].filter(Boolean).join(' • ') || '-'}</Text>
      ),
    },
    {
      key: 'status',
      label: t('admin.users.status', 'Status'),
      render: (r) => (
        <VStack space="xs" alignItems="flex-start" width="$full">
          <StatusBadge status={r.status} />
          {r.status === STATUS.IN_PROGRESS && <ProgressCell progress={r.progress} />}
        </VStack>
      ),
    },
  ];

  // ---- execute --------------------------------------------------------------------------------------------------
  const picked = [...selected.values()].filter((r) => r.sourceLcId !== toLc?.value);
  const skipped = selected.size - picked.length;
  const canProceed = selected.size > 0 && !!toLc;

  const execute = async (): Promise<void> => {
    if (!toLc) return;
    setSubmitting(true);
    let failed = skipped;
    const reasons = new Set<string>();
    if (skipped) reasons.add(t('admin.assignUsers.participantReassign.alreadyThere', 'Participant is already assigned to the selected Coach'));
    let started: string[] = [];
    try {
      const result = await reassignParticipants({
        targetLcId: toLc.value,
        reason,
        participants: picked.map((r) => ({ participantId: r.id, sourceLcId: r.sourceLcId })),
      });
      started = result.started;
      failed += result.failed.length;
      result.failed.forEach((f) => reasons.add(f.error));
    } catch (e: any) {
      failed += picked.length;
      reasons.add(e?.message || 'Reassignment failed');
    } finally {
      setSubmitting(false);
    }

    if (started.length) {
      setSelected((prev) => {
        const next = new Map(prev);
        started.forEach((id) => next.delete(id));
        return next;
      });
      setReloadKey((k) => k + 1);
    }
    const detail = [...reasons].slice(0, 2).join('; ');
    const startedMessage = t(
      'admin.assignUsers.participantReassign.started',
      'The participant reassignment process has started. You will be notified once the batch is completed.'
    );
    if (failed === 0) {
      showAlert('success', startedMessage);
      setConfirmOpen(false);
    } else if (started.length) {
      showAlert('warning', `${startedMessage} ${failed} participant(s) could not be queued${detail ? `: ${detail}` : ''}`);
    } else {
      showAlert('error', `The reassignment could not be started${detail ? `: ${detail}` : ''}`);
    }
  };

  const reasonLabel = REASSIGNMENT_REASONS.find((r) => r.value === reason)?.label || reason;

  return (
    <VStack space="md" width="100%">
      {/* Step 1 */}
      <Card {...(AssignUsersStyles.tableCardStyles as any)}>
        <VStack space="md" width="100%">
          <VStack space="xs">
            <Text {...(AssignUsersStyles.tableTitleText as any)}>
              {t('admin.assignUsers.participantReassign.step1', 'Step 1: Filter & Select Assigned Participants')}
            </Text>
            <Text {...(AssignUsersStyles.tableSubtitleText as any)}>
              {t('admin.assignUsers.participantReassign.step1Desc', 'Choose the current Coach, then tick the participants to move')}
            </Text>
          </VStack>
          <HStack space="md" flexWrap="wrap">
            <Box flex={1} minWidth={240}>
              <Text size="sm" mb="$1">{t('admin.assignUsers.participantReassign.fromLc', 'From Current Coach')}</Text>
              <PaginatedSelect
                fetchFn={fetchFromCoaches}
                value={fromLc?.value}
                displayValue={fromLc?.label}
                placeholder={t('admin.assignUsers.participantReassign.chooseFromLc', 'Select current Coach')}
                modalTitle={t('admin.assignUsers.participantReassign.fromLc', 'From Current Coach')}
                onChange={(value, label) => setFromLc(value ? { value, label } : null)}
              />
            </Box>
            <Box flex={1} minWidth={240}>
              <Text size="sm" mb="$1">{t('common.search', 'Search')}</Text>
              <Input>
                <InputField
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('admin.assignUsers.participantReassign.searchPlaceholder', 'Search participants by name')}
                />
              </Input>
            </Box>
          </HStack>

          <Text size="sm">
            {fromLc
              ? t('admin.assignUsers.participantReassign.showing', 'Showing {{n}} assigned participant(s)').replace('{{n}}', String(total))
              : t('admin.assignUsers.participantReassign.pickLcFirst', 'Select a Coach to see their participants')}
            {selected.size > 0 ? ` · ${selected.size} selected` : ''}
          </Text>

          {rows.length > 0 && (
            <HStack space="md">
              <Pressable onPress={() => toggle(rows, !allOnPage)}>
                <Text size="sm" color={theme.tokens.colors.primary500}>
                  {allOnPage
                    ? t('admin.assignUsers.participantReassign.unselectPage', 'Unselect this page')
                    : t('admin.assignUsers.participantReassign.selectPage', 'Select this page')}
                </Text>
              </Pressable>
              {selected.size > 0 && (
                <Pressable onPress={() => setSelected(new Map())}>
                  <Text size="sm" color={theme.tokens.colors.mutedForeground}>
                    {t('admin.assignUsers.participantReassign.clear', 'Clear selection')}
                  </Text>
                </Pressable>
              )}
            </HStack>
          )}

          <DataTable
            data={rows}
            columns={columns}
            getRowKey={(r: Row) => r.id}
            isLoading={loading}
            emptyMessage="common.noDataFound"
            responsive={false}
            minWidth={800}
            onRowClick={(r: Row) => toggle([r], !selected.has(r.id))}
            pagination={{
              enabled: true,
              pageSize,
              maxPageNumbers: 5,
              showPageSizeSelector: true,
              pageSizeOptions: [5, 10, 25, 50],
              serverSide: { total, count: page },
            }}
            onPageChange={setPage}
            onPageSizeChange={(s: number) => setPageSize(s)}
          />
        </VStack>
      </Card>

      {/* Step 2 */}
      <Card {...(AssignUsersStyles.tableCardStyles as any)}>
        <VStack space="md" width="100%">
          <VStack space="xs">
            <Text {...(AssignUsersStyles.tableTitleText as any)}>
              {t('admin.assignUsers.participantReassign.step2', 'Step 2: Destination Coach & Transfer Policy')}
            </Text>
            <Text {...(AssignUsersStyles.tableSubtitleText as any)}>
              {t('admin.assignUsers.participantReassign.step2Desc', 'Select the target Coach to receive the selected participants')}
            </Text>
          </VStack>
          <HStack space="md" flexWrap="wrap">
            {!isSupervisor && (
              <Box flex={1} minWidth={240}>
                <Text size="sm" mb="$1">{t('admin.assignUsers.participantReassign.supervisor', 'Supervisor (optional filter)')}</Text>
                <PaginatedSelect
                  fetchFn={fetchSupervisors}
                  value={supervisor?.value}
                  displayValue={supervisor?.label}
                  placeholder={t('admin.filters.chooseSupervisor', 'Choose Supervisor')}
                  modalTitle={t('admin.filters.selectSupervisor', 'Select Supervisor')}
                  onChange={(value, label) => {
                    setSupervisor(value ? { value, label } : null);
                    setToLc(null);
                  }}
                />
              </Box>
            )}
            <Box flex={1} minWidth={240}>
              <Text size="sm" mb="$1">{t('admin.assignUsers.participantReassign.targetLc', 'Target Coach (Destination)')} <Text color="$red600">*</Text></Text>
              <PaginatedSelect
                fetchFn={fetchToCoaches}
                dependencyKey={`${supervisor?.value || 'all'}|${sourceKey}`}
                value={toLc?.value}
                displayValue={toLc?.label}
                placeholder={t('admin.assignUsers.participantReassign.chooseToLc', 'Select destination Coach')}
                modalTitle={t('admin.assignUsers.participantReassign.targetLc', 'Target Coach (Destination)')}
                onChange={(value, label) => setToLc(value ? { value, label } : null)}
              />
            </Box>
            <Box flex={1} minWidth={240}>
              <Text size="sm" mb="$1">{t('admin.assignUsers.participantReassign.reason', 'Reason for Reassignment')} <Text color="$red600">*</Text></Text>
              <Select options={REASSIGNMENT_REASONS} value={reason} onChange={(v: string) => setReason(v)} />
            </Box>
          </HStack>
          <Button isDisabled={!canProceed} opacity={canProceed ? 1 : 0.5} onPress={() => setConfirmOpen(true)}>
            <LucideIcon name="ArrowLeftRight" size={16} color="white" />
            <ButtonText ml="$2">
              {t('admin.assignUsers.participantReassign.proceed', 'Proceed to Reassign {{n}} Participants to Target Coach').replace('{{n}}', String(selected.size))}
            </ButtonText>
          </Button>
        </VStack>
      </Card>

      <Modal
        isOpen={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        headerTitle={t('admin.assignUsers.participantReassign.confirmTitle', 'Confirm Participant Reassignment')}
        confirmButtonText={t('admin.assignUsers.participantReassign.execute', 'Execute Reassignment')}
        cancelButtonText={t('common.cancel', 'Cancel')}
        onConfirm={execute}
        confirmLoading={submitting}
      >
        <VStack space="sm">
          <Text>
            {selected.size} {t('admin.assignUsers.participantReassign.selected', 'selected')} → <Text bold>{toLc?.label}</Text>
          </Text>
          <Text size="sm">{t('admin.assignUsers.participantReassign.reason', 'Reason for Reassignment')}: {reasonLabel}</Text>
          {skipped > 0 && (
            <Text size="sm" color="$warning600">
              {skipped} {t('admin.assignUsers.participantReassign.skipNote', 'participant(s) already belong to the target Coach and will be skipped')}
            </Text>
          )}
          <VStack space="xs" maxHeight={260} overflow="scroll">
            {[...selected.values()].map((r) => (
              <HStack key={r.id} justifyContent="space-between">
                <Text size="sm">{r.name}</Text>
                <Text size="xs" color={theme.tokens.colors.mutedForeground}>
                  {t('admin.assignUsers.participantReassign.from', 'From')}: {r.sourceLcName}
                </Text>
              </HStack>
            ))}
          </VStack>
        </VStack>
      </Modal>
    </VStack>
  );
};

export default ParticipantReassign;
