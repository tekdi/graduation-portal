import { getParticipantsList } from '../../../../services/participantService';

/** Largest page the participants API serves. */
const API_PAGE_SIZE = 100;

/** Reads a plain value or a `{ label }` / `{ name }` object as text. */
const pickText = (value: any): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return String(value.label ?? value.name ?? value.value ?? '');
  return String(value);
};

/** Every participant assigned to the user (optionally of one status), sorted by name. */
export const fetchAllParticipants = async (userId: string, status?: string) => {
  const rows: any[] = [];
  let page = 1;
  let total = 0;

  do {
    const response = await getParticipantsList({ userId, status, page, limit: API_PAGE_SIZE });
    const data = response?.result?.data || [];
    rows.push(...data);
    total = response?.total ?? rows.length;
    if (data.length === 0) break;
    page += 1;
  } while ((page - 1) * API_PAGE_SIZE < total);

  return (
    rows
      // Offline responses come from the cache and ignore the status parameter.
      .filter(row => !status || !row.status || row.status === status)
      .map(row => ({
        userId: String(row.userId),
        name: String(row.name || row.userDetails?.name || row.userId),
        nationalId: pickText(
          row.national_id ?? row.nationalId ?? row.userDetails?.national_id ?? row.userDetails?.nationalId,
        ),
        site: pickText(row.site ?? row.userDetails?.site ?? row.site_name ?? row.userDetails?.site_name),
      }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.userId.localeCompare(b.userId))
  );
};
