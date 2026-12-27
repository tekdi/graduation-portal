/** Relative paths under `BRAC_REPORTING_API_BASE_URL` (no leading slash required). */
export const BRAC_REPORTING_ENDPOINTS = {
  /** GET — fetch the LC dashboard overview for a coach (?coachId=...). */
  OVERVIEW: 'lc-dashboard/overview',
  /** GET — source ids of a coach's participants matching gender/pathway (?coachId=...). */
  PARTICIPANT_IDS: 'lc-dashboard/participants',
  /** GET — fetch a single participant's outcome indicators (?participantId=...). */
  OUTCOMES: 'lc-dashboard/outcomes',
  /** GET — fetch the coach-level graduation overview (?coachId=...). */
  GRADUATION_OVERVIEW: 'lc-dashboard/graduation-overview',
  /** GET — graduation criteria dashboard for the caller's scope (any role); filters: provinceIds, siteIds, coachIds, gender, pathway. */
  GRADUATION_CRITERIA: 'graduation-criteria',
  /** GET — participants in the caller's scope (same filters), for the individual readiness picker. */
  GRADUATION_CRITERIA_PARTICIPANTS: 'graduation-criteria/participants',
  /** GET — fetch a single participant's graduation readiness checklist (?participantId=...). */
  GRADUATION_READINESS: 'graduation-readiness',
  /** GET — criteria answers of one participant's submissions (?participantId=...&formType=...). */
  GRADUATION_ANSWERS: 'lc-dashboard/graduation-answers',
  /** DELETE — remove all stored raw reporting data. Path unconfirmed against the live backend. */
  DELETE_RAW_DATA: '',
  /*
   * Reports dashboard (admin, supervisor, report manager). Scope comes from the access token;
   * query params only filter: provinceIds, siteIds, coachIds, gender, pathway, dateFrom, dateTo
   * (enrollment date), programFrom, programTo (program date).
   */
  /** GET — province lock and coach options for the filter bar. */
  REPORT_FILTERS: 'supervisor-dashboard/filters',
  /** GET — output indicator topics. */
  REPORT_OUTPUT: 'supervisor-dashboard/output-overview',
  /** GET — cumulative outcome indicator topics. */
  REPORT_OUTCOME: 'supervisor-dashboard/outcome-cumulative',
  /** GET — outcome topics of one participant (?participantId=). */
  REPORT_OUTCOME_INDIVIDUAL: 'supervisor-dashboard/outcome-individual',
  /** GET — graduation criteria dashboard. */
  REPORT_GRADUATION: 'supervisor-dashboard/graduation-overview',
  /** GET — participant table (?search=&page=&limit=&all=); append /:id for one participant. */
  REPORT_PARTICIPANTS: 'supervisor-dashboard/participants',
} as const;
