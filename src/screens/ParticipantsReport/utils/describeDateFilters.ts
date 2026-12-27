import type { ReportFilters } from '../types';

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const range = (from: string, to: string) => {
  if (from && to) return `from ${formatDate(from)} to ${formatDate(to)}`;
  return from ? `from ${formatDate(from)}` : `up to ${formatDate(to)}`;
};

/** The note under the filters: what the selected date range does to the figures. */
export const describeDateFilters = ({
  dateFrom,
  dateTo,
  programFrom,
  programTo,
}: ReportFilters) => {
  const enrolled =
    dateFrom || dateTo
      ? `participants enrolled ${range(dateFrom, dateTo)}`
      : 'all participants';

  if (!programFrom && !programTo) {
    return `Showing ${enrolled}, with all their activity to date. Trend graphs show the last 12 months.`;
  }

  const end = programTo ? formatDate(programTo) : 'today';
  return (
    `Showing ${enrolled} who were assigned to a coach by ${end}. ` +
    `Activity is counted ${range(programFrom, programTo)}. ` +
    `Assigned, contacted, consent, SLA, graduation and outcome figures show the position as of ${end}.`
  );
};
