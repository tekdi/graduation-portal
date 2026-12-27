import React, { useEffect, useState } from 'react';
import { Box, HStack, LucideIcon, Pressable, Select, Text, VStack } from '@ui';
import DatePicker from '@components/ui/Inputs/DatePicker';
import { getProvincesList, getSitesByProvince } from '../../../services/usersService';
import type { DateType, FilterOptions, ReportFilters } from '../types';
import { filterStyles } from '../../../components/Filter/Styles';
import { participantsReportStyles as styles } from '../Styles';
import { describeDateFilters } from '../utils/describeDateFilters';

const ALL = 'all';
const SITE_PAGE_SIZE = 100;

type Option = { label: string; value: string };

const toOption = (entity: any): Option => ({
  label: entity.name || entity.metaInformation?.name || entity._id,
  value: entity._id,
});

const loadSites = async (provinceId: string) => {
  const sites: any[] = [];
  for (let page = 1; ; page++) {
    const response = await getSitesByProvince({ provinceId, page, limit: SITE_PAGE_SIZE });
    const batch = response.result?.data || [];
    sites.push(...batch);
    if (batch.length < SITE_PAGE_SIZE) return sites;
  }
};

const Field = ({ children }: { children: React.ReactNode }) => (
  <Box minWidth={110} flexGrow={1} flexShrink={1} flexBasis={120} maxWidth={150}>
    {children}
  </Box>
);

const FilterSelect = ({
  allLabel,
  options,
  value,
  onChange,
  disabled,
}: {
  allLabel: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) => (
  <Field>
    <Select
      options={[{ label: allLabel, value: ALL }, ...options]}
      value={value}
      onChange={(next: string) => onChange(next === ALL ? '' : next)}
      placeholder={allLabel.replace(/^All /, '')}
      disabled={disabled}
      {...filterStyles.input}
    />
  </Field>
);

const toDate = (value: string) => (value ? new Date(`${value}T00:00:00`) : undefined);

const DATE_TYPE_OPTIONS = [
  { label: 'Enrollment date', value: 'enrollment' },
  { label: 'Program date', value: 'program' },
];

/** The date type and its one From / To range; the range carries over when the type changes. */
const DateFilter = ({
  filters,
  onChange,
}: {
  filters: ReportFilters;
  onChange: (changes: Partial<ReportFilters>) => void;
}) => {
  const isProgram = filters.dateType === 'program';
  const from = isProgram ? filters.programFrom : filters.dateFrom;
  const to = isProgram ? filters.programTo : filters.dateTo;

  const apply = (dateType: DateType, nextFrom: string, nextTo: string) => {
    const program = dateType === 'program';
    onChange({
      dateType,
      dateFrom: program ? '' : nextFrom,
      dateTo: program ? '' : nextTo,
      programFrom: program ? nextFrom : '',
      programTo: program ? nextTo : '',
    });
  };

  return (
    <HStack gap="$2" flexWrap="wrap" alignItems="center" mb="$3">
      <Box width={180}>
        <Select
          options={DATE_TYPE_OPTIONS}
          value={filters.dateType}
          onChange={(next: string) => apply(next as DateType, from, to)}
          {...filterStyles.input}
        />
      </Box>
      <Box width={150}>
        <DatePicker
          value={from}
          onChange={next => apply(filters.dateType, next, to)}
          placeholder="From date"
          {...filterStyles.input}
          valueFormat="YYYY-MM-DD"
          maximumDate={toDate(to)}
        />
      </Box>
      <Box width={150}>
        <DatePicker
          value={to}
          onChange={next => apply(filters.dateType, from, next)}
          placeholder="To date"
          {...filterStyles.input}
          valueFormat="YYYY-MM-DD"
          minimumDate={toDate(from)}
        />
      </Box>
    </HStack>
  );
};

const FilterBar = ({
  filters,
  options,
  showPathway,
  onChange,
  onClear,
}: {
  filters: ReportFilters;
  options?: FilterOptions;
  showPathway: boolean;
  onChange: (changes: Partial<ReportFilters>) => void;
  onClear: () => void;
}) => {
  const [provinces, setProvinces] = useState<Option[]>([]);
  const [sites, setSites] = useState<Option[]>([]);
  const [listError, setListError] = useState('');

  const locked = !!options?.provinceLocked;
  const provinceId = locked ? options?.province?.id || '' : filters.provinceId;

  useEffect(() => {
    getProvincesList()
      .then(list => setProvinces(list.map(toOption)))
      .catch(() => setListError('Unable to load provinces.'));
  }, []);

  useEffect(() => {
    setSites([]);
    if (!provinceId) return;
    let cancelled = false;
    loadSites(provinceId)
      .then(list => {
        if (!cancelled) setSites(list.map(toOption));
      })
      .catch(() => {
        if (!cancelled) setListError('Unable to load sites.');
      });
    return () => {
      cancelled = true;
    };
  }, [provinceId]);

  const lockedProvince = options?.province
    ? [{ label: options.province.name, value: options.province.id }]
    : [];

  return (
    <Box>
      <VStack {...filterStyles.container} mt={0}>
        <HStack {...filterStyles.titleContainer}>
          <HStack alignItems="center">
            <LucideIcon name="Filter" size={16} color="$mutedForeground" />
            <Text {...filterStyles.titleText}>Filters</Text>
          </HStack>
          <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear filters">
            <Text {...filterStyles.clearLinkText} $web-cursor="pointer">
              Clear
            </Text>
          </Pressable>
        </HStack>
        <DateFilter filters={filters} onChange={onChange} />
        <HStack gap="$2" flexWrap="wrap" alignItems="center">
        <FilterSelect
          allLabel="All Provinces"
          options={locked ? lockedProvince : provinces}
          value={provinceId}
          // A different province invalidates the selected site and coach.
          onChange={next => onChange({ provinceId: next, siteId: '', coachId: '' })}
          disabled={locked}
        />
        <FilterSelect
          allLabel="All Sites"
          options={sites}
          value={filters.siteId}
          onChange={siteId => onChange({ siteId, coachId: '' })}
          disabled={!provinceId}
        />
        <FilterSelect
          allLabel="All Coaches"
          options={(options?.coaches || []).map(coach => ({ label: coach.name, value: coach.id }))}
          value={filters.coachId}
          onChange={coachId => onChange({ coachId })}
        />
        <FilterSelect
          allLabel="All Genders"
          options={[
            { label: 'Female', value: 'female' },
            { label: 'Male', value: 'male' },
            { label: 'Other', value: 'other' },
          ]}
          value={filters.gender}
          onChange={gender => onChange({ gender })}
        />
        {showPathway && (
          <FilterSelect
            allLabel="All Pathways"
            options={[
              { label: 'Employment', value: 'employment' },
              { label: 'Entrepreneurship', value: 'entrepreneurship' },
            ]}
            value={filters.pathway}
            onChange={pathway => onChange({ pathway })}
          />
        )}
        </HStack>
        <Text {...styles.mutedText} mt="$3" accessibilityLiveRegion="polite">
          {describeDateFilters(filters)}
        </Text>
      </VStack>
      {!!listError && (
        <Text color="$error600" mt="$2">
          {listError}
        </Text>
      )}
    </Box>
  );
};

export default FilterBar;
