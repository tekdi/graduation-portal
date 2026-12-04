import type { CriterionEvidenceData, CriterionReason } from './types';

/** Translation key of the label shown for a criterion's status. */
export const criterionStatusKey = (
  status: string,
  reason?: CriterionReason,
  evidence?: CriterionEvidenceData,
): string => {
  if (status === 'achieved') return 'graduationEvidence.status.achieved';
  if (status === 'on_track') return 'graduationEvidence.status.onTrack';
  // Once the endline is in, a criterion can no longer be recovered.
  if (status === 'at_risk') {
    return evidence?.endlineDate ? 'graduationEvidence.status.notAchieved' : 'graduationEvidence.status.atRisk';
  }
  if (reason === 'no_data_source') return 'graduationEvidence.status.noDataSource';
  if (reason === 'incomplete_answers') return 'graduationEvidence.status.incompleteAnswers';
  return 'graduationEvidence.status.notYetAssessed';
};
