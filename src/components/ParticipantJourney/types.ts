/** A participant's programme milestones, as returned by the reporting service. */
export interface FormMilestone {
  count: number;
  lastSubmittedAt: string | null;
}

export interface ParticipantJourneyData {
  assignedAt: string | null;
  householdProfile: FormMilestone & { collectedAt: string | null };
  onboardedAt: string | null;
  logVisits: FormMilestone;
  individualVisits: FormMilestone;
  midlines: FormMilestone;
  endlines: FormMilestone;
}

/** Forms whose answers feed the graduation criteria. */
export type CriteriaFormType = 'household_profiling' | 'home_visit' | 'midline' | 'endline';

export interface CriteriaAnswers {
  formType: CriteriaFormType;
  submissions: {
    id: string;
    visitDate: string | null;
    submittedAt: string | null;
    usedInCalculation: boolean;
    criteria: {
      key: string;
      name: string;
      pillar: string;
      answers: { key: string; code: string; question: string; answer: string | null }[];
    }[];
  }[];
}
