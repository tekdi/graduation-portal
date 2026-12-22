/**
 * A supervisor's / coach's work scope: the provinces and sites they operate in.
 * Stored on the user as `work_provinces` / `work_sites` (arrays); `province` / `site`
 * are the single "where the person lives" fields.
 */
const toId = (v: any): string => {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return String(v.value || v._id || v.id || '');
};

const toIdList = (raw: any): string[] =>
  (Array.isArray(raw) ? raw : raw ? [raw] : []).map(toId).filter(Boolean);

/** Province ids the user works in. Legacy staff records (no work_provinces yet) fall back to their single province. */
export const getWorkProvinceIds = (user: any): string[] => {
  const ids = toIdList(user?.work_provinces ?? user?.workProvinces);
  if (ids.length > 0) return ids;
  const own = toId(user?.province);
  return own ? [own] : [];
};

/** Site ids the user works in (empty = whole province(s)). */
export const getWorkSiteIds = (user: any): string[] =>
  toIdList(user?.work_sites ?? user?.workSites);

/** Comma-joined labels of an entity array (`[{value,label}]`), '' when none. */
export const getWorkLabels = (raw: any): string =>
  (Array.isArray(raw) ? raw : [])
    .map((e: any) => (e && typeof e !== 'string' ? e.label || e.name || '' : ''))
    .filter(Boolean)
    .join(', ');

const labelOf = (e: any): string =>
  e && typeof e !== 'string' ? String(e.label || e.name || '') : '';

/**
 * "Province 1: Site1, Site2   Province 2: Site 3, Site 4" for a user's work scope.
 * `provinceLookup` / `siteLookup` (id -> entity with externalId) are used to place each site under its
 * province (site.externalId starts with `${province.externalId}-`). Sites that cannot be placed go under
 * the only province when there is one, otherwise they are appended as "Sites: ...".
 */
export const formatWorkScope = (
  user: any,
  provinces: any[] = [],
  sites: any[] = [],
): string => {
  const wp: any[] = Array.isArray(user?.work_provinces) ? user.work_provinces : [];
  const ws: any[] = Array.isArray(user?.work_sites) ? user.work_sites : [];
  if (wp.length === 0 && ws.length === 0) return '';

  const provinceById = new Map(provinces.map((p: any) => [String(p._id), p]));
  const siteById = new Map(sites.map((s: any) => [String(s._id), s]));
  const groups = wp.map((p: any) => {
    const id = toId(p);
    const full = provinceById.get(id);
    return { externalId: full?.externalId || p?.externalId || '', label: labelOf(p) || full?.name || '', sites: [] as string[] };
  });
  const unplaced: string[] = [];

  ws.forEach((s: any) => {
    const full = siteById.get(toId(s));
    const label = labelOf(s) || full?.name || '';
    if (!label) return;
    const siteExt = String(full?.externalId || s?.externalId || '');
    const group = siteExt ? groups.find((g) => g.externalId && siteExt.startsWith(`${g.externalId}-`)) : undefined;
    if (group) group.sites.push(label);
    else if (groups.length === 1) groups[0].sites.push(label);
    else unplaced.push(label);
  });

  const parts = groups.filter((g) => g.label).map((g) => (g.sites.length ? `${g.label}: ${g.sites.join(', ')}` : g.label));
  if (unplaced.length) parts.push(`Sites: ${unplaced.join(', ')}`);
  return parts.join('   ');
};
