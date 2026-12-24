/** Why a graduation criterion has its status, as returned by the reporting service. */
export interface CriterionEvidenceData {
  rule: string | null;
  summary: string;
  programMonth: number | null;
  programStart: string | null;
  programStartSource: 'assigned_to_coach' | 'enrolment_date' | null;
  endlineDate: string | null;
  dataPoints?: { date: string; form: string; answer: string; passed: boolean | null }[];
  breakdown?: { key: string; question: string; answer: string | null; points: number }[];
  score?: { value: number; minimum: number; form: string };
}

export type CriterionReason = 'awaiting_data' | 'incomplete_answers' | 'no_data_source';
