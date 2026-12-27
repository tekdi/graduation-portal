/** Response shapes of the reporting service's dashboard endpoints. */
import type { CriterionEvidenceData, CriterionReason } from '@components/CriterionEvidence/types';
import type { ParticipantJourneyData } from '@components/ParticipantJourney/types';

/** Which date the single From / To range applies to. */
export type DateType = 'enrollment' | 'program';

export interface ReportFilters {
  provinceId: string;
  siteId: string;
  coachId: string;
  gender: string;
  pathway: string;
  /** Only the pair of dates belonging to this type is filled. */
  dateType: DateType;
  /** YYYY-MM-DD, selects participants by enrollment (onboarding) date. */
  dateFrom: string;
  dateTo: string;
  /** YYYY-MM-DD, the period of activity the figures report on. */
  programFrom: string;
  programTo: string;
}

export const EMPTY_FILTERS: ReportFilters = {
  provinceId: '',
  siteId: '',
  coachId: '',
  gender: '',
  pathway: '',
  dateType: 'enrollment',
  dateFrom: '',
  dateTo: '',
  programFrom: '',
  programTo: '',
};

export interface FilterOptions {
  role: string;
  provinceLocked: boolean;
  province: { id: string; name: string } | null;
  noAccess: boolean;
  coaches: { id: string; name: string }[];
}

export type ValueUnit = 'count' | 'percent' | 'currency' | 'score';

export interface ReportCard {
  id: string;
  label: string;
  value: number | null;
  unit: ValueUnit;
  detail?: string;
  /** Set when the indicator cannot be calculated; holds the reason. */
  unavailable?: string;
  /** Short rating shown under the value, e.g. "High reach". */
  badge?: string;
  /** Colours the value: danger (red), success (green) or warning (orange). */
  tone?: Tone;
  /** Shown instead of the number, for text values such as a list of categories. */
  text?: string;
  /** Hex colour for the value; takes precedence over `tone`. */
  color?: string;
  /** Background tint of the card. */
  tint?: string;
}

export type Tone = 'danger' | 'success' | 'warning';

export interface ReportChart {
  id: string;
  title: string;
  type: 'trend' | 'breakdown' | 'pie';
  unit: ValueUnit;
  categories: string[];
  yLabel?: string;
  subtitle?: string;
  /** 'donut' draws a pie chart with a hole. */
  variant?: 'donut';
  /** Slice colours of a pie chart, in category order. */
  colors?: string[];
  series: { id: string; label: string; data: (number | null)[]; tooltips?: string[]; color?: string; dashed?: boolean }[];
}

export interface ReportTopic {
  id: string;
  title: string;
  description: string;
  cards: ReportCard[];
  charts: ReportChart[];
  /** Heading and bullet points of the Key Insights box under the Snapshot cards. */
  insightsTitle?: string;
  insights?: string[];
  /** One tone per insight, colouring its bullet. */
  insightTones?: Tone[];
  /** Hex colour per insight bullet; takes precedence over `insightTones`. */
  insightColors?: string[];
  /** When present the Graphs tab shows these numbered sections instead of `charts`. */
  sections?: ReportSection[];
  /** Titled groups of cards shown on Snapshot instead of `cards`. */
  cardGroups?: { id: string; title: string; cards: ReportCard[] }[];
  /** Topic whose data is not ready; shown as "Coming Soon" instead of tabs. */
  comingSoon?: boolean;
  /** Coloured rows with a count and share badge, shown on Snapshot under the cards. */
  reasonBreakdown?: { title: string; items: { label: string; count: number; percent: number; color: string }[] };
}

export interface ReportSection {
  id: string;
  title: string;
  subtitle?: string;
  /** Cards shown above the chart. */
  cards?: ReportCard[];
  chart?: ReportChart;
  /** Several charts in one section; used instead of `chart`. */
  charts?: ReportChart[];
  /** Figures shown in a strip under the chart, tinted with `tint`. */
  summary?: { label: string; value: string; color?: string }[];
  tint?: string;
  /** Line chart shown while the section's "Trend Over Time" switch is on (the default); `charts`/`periodCards` show when it is off. */
  trend?: ReportChart;
  /** Baseline / Month 6 / Current boxes shown when the trend switch is off. */
  periodCards?: { label: string; value: number | null; unit: ValueUnit; badge?: string | null; highlight?: boolean; color?: string; badgeColor?: string }[];
  /** Banner shown above this section, e.g. the start of a pathway. */
  groupLabel?: string;
  groupColor?: string;
  groupTint?: string;
}

export interface TopicReport {
  topics: ReportTopic[];
  participantCount: number;
}

export interface IndividualOutcomeReport {
  topics: ReportTopic[];
  participant: Omit<ParticipantRow, 'achievedCount' | 'readinessBand'>;
}

export interface CountShare {
  count: number;
  percent: number | null;
}

export interface GraduationReport {
  participantCount: number;
  totalParticipants: number;
  activeParticipants: number;
  totalExits: number;
  graduationRate: number | null;
  exitDistribution: ({ id: string; label: string } & CountShare)[];
  timeline: {
    month: string;
    graduated: number;
    completed_below_threshold: number;
    dropped_off: number;
  }[];
  readiness: ({ id: string; label: string; detail: string } & CountShare)[];
  indicators: {
    key: string;
    name: string;
    pillar: string;
    pathway: string;
    applicable: number;
    achieved: CountShare;
    onTrack: CountShare;
    atRisk: CountShare;
    noData: CountShare;
  }[];
}

export interface ParticipantRow {
  id: string;
  name: string;
  gender: string | null;
  pathway: string | null;
  status: string;
  province: string | null;
  site: string | null;
  coach: string | null;
  enrollmentDate: string | null;
  achievedCount: number;
  readinessBand: string;
}

export interface ParticipantPage {
  total: number;
  page: number;
  limit: number;
  data: ParticipantRow[];
}

export interface ParticipantDetailReport {
  participant: Omit<ParticipantRow, 'achievedCount' | 'readinessBand'>;
  journey?: ParticipantJourneyData;
  readiness: {
    achievedCount: number;
    totalIndicators: number;
    readinessBand: string;
    indicators: {
      key: string;
      name: string;
      pillar: string;
      status: string;
      value: number | null;
      target: string;
      reason?: CriterionReason;
      evidence?: CriterionEvidenceData;
    }[];
  };
  outcomes: {
    metrics: Record<string, OutcomeMetric>;
    agencyAndControl: OutcomeMetric;
  } | null;
}

export interface OutcomeMetric {
  value: number | null;
  baselineValue: number | null;
  percentFromBaseline: number | null;
  label?: string | null;
}
