export interface CreateProposalDto {
  title: string;
  description: string;
  contactName: string;
  contactEmail: string;
  organizationName?: string;
  expectedBudget?: string;
  timeline?: string;
  additionalNotes?: string;
}
