/**
 * Helpers for the `hierarchy` of a user / participant: an array of `{ level, id }`.
 *   level 0 -> the coach (org_admin) the participant is mapped to
 *   level 1 -> that coach's supervisor (tenant_admin)
 */
export const HIERARCHY_LEVEL = {
  COACH: 0,
  SUPERVISOR: 1,
} as const;

export type HierarchyEntry = { level: number | string; id: string | number };

/**
 * Id of the user at the given hierarchy level, or '' when there is none.
 * `source` is either the hierarchy array itself or an object carrying it
 * (`source.hierarchy`, or `source.extra.hierarchy` as a fallback).
 */
export const getHierarchyUserId = (source: any, level: number): string => {
  const hierarchy: HierarchyEntry[] | undefined = Array.isArray(source)
    ? source
    : Array.isArray(source?.hierarchy)
      ? source.hierarchy
      : source?.extra?.hierarchy;
  if (!Array.isArray(hierarchy)) return '';
  const entry = hierarchy.find(item => Number(item?.level) === level);
  return entry?.id != null ? String(entry.id) : '';
};
