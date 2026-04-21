// Constants for the Projects module. Keep all magic strings/numbers here so that
// changing a default does not require hunting through service code.

import { ProjectLifecycleStatus } from './schemas/project.schema';

// Counter document key used to atomically generate Project.projectNo
export const PROJECT_NO_COUNTER_KEY = 'project_no';

// Pagination defaults and bounds for list/export queries.
export const LIST_DEFAULT_PAGE = 1;
export const LIST_DEFAULT_PAGE_SIZE = 20;
export const LIST_MAX_PAGE_SIZE = 100;

// Hard upper bound on number of rows returned by export endpoint, to keep
// memory usage bounded for the manual CSV implementation.
export const EXPORT_MAX_ROWS = 5000;

// Length limits for DTO validation. Keeping them here means dto files do not
// each declare their own.
export const FIELD_LIMITS = {
  RICH_TEXT_MAX: 20000,
  SHORT_TEXT_MAX: 500,
  CONTACT_FIELD_MAX: 200,
  PHONE_MAX: 64,
  ID_STRING_MAX: 64,
  SEARCH_MAX: 200,
} as const;

// Whitelist of sortable fields for the list endpoint. Anything not here is
// rejected by the DTO regex.
export const SORTABLE_FIELDS = [
  'createdAt',
  'popularity',
  'projectNo',
  'name',
] as const;

// Vote weights used when recomputing Project.popularity from preference votes.
// These weights are intentionally simple integers/floats; tweak as a team.
export const VOTE_WEIGHTS = { first: 1, second: 0.5, third: 0.25 } as const;

// Allowed preference vote ranks (1 = first preference, 3 = third).
export const VOTE_RANKS = [1, 2, 3] as const;
export type VoteRank = (typeof VOTE_RANKS)[number];

// Lifecycle statuses in which a project is eligible to receive student votes.
// Only formally released proposals accept preference votes.
export const VOTABLE_LIFECYCLE_STATUSES: ProjectLifecycleStatus[] = [
  ProjectLifecycleStatus.RELEASED,
];

// Lifecycle status transitions allowed for admin-driven status changes.
// Each key is the current state; the array lists permitted next states.
export const LIFECYCLE_TRANSITIONS: Record<
  ProjectLifecycleStatus,
  ProjectLifecycleStatus[]
> = {
  [ProjectLifecycleStatus.DRAFT]: [ProjectLifecycleStatus.SUBMITTED],
  [ProjectLifecycleStatus.PENDING_GUEST_REVIEW]: [
    ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION,
    ProjectLifecycleStatus.REJECTED,
  ],
  [ProjectLifecycleStatus.PENDING_SPONSOR_CONFIRMATION]: [
    ProjectLifecycleStatus.SUBMITTED,
    ProjectLifecycleStatus.REJECTED,
  ],
  [ProjectLifecycleStatus.SUBMITTED]: [
    ProjectLifecycleStatus.UNDER_REVIEW,
    ProjectLifecycleStatus.REJECTED,
    // Sponsor may leave the queue instantly; admin PATCH may also use these edges.
    ProjectLifecycleStatus.DRAFT,
    ProjectLifecycleStatus.CLOSED,
  ],
  [ProjectLifecycleStatus.UNDER_REVIEW]: [
    ProjectLifecycleStatus.APPROVED,
    ProjectLifecycleStatus.REJECTED,
    ProjectLifecycleStatus.CLOSED,
  ],
  [ProjectLifecycleStatus.APPROVED]: [
    ProjectLifecycleStatus.RELEASED,
    ProjectLifecycleStatus.CLOSED,
  ],
  [ProjectLifecycleStatus.REJECTED]: [
    ProjectLifecycleStatus.DRAFT,
    ProjectLifecycleStatus.CLOSED,
  ],
  [ProjectLifecycleStatus.RELEASED]: [],
  [ProjectLifecycleStatus.CLOSED]: [ProjectLifecycleStatus.DRAFT],
};

// Lifecycle statuses in which the owning sponsor is allowed to edit a project.
export const SPONSOR_EDITABLE_STATUSES: ProjectLifecycleStatus[] = [
  ProjectLifecycleStatus.DRAFT,
];

// CSV export columns: stable order shared between header and row builder.
export const CSV_COLUMNS = [
  'projectNo',
  'name',
  'degreeType',
  'portfolio',
  'category',
  'criticality',
  'lifecycleStatus',
  'releaseState',
  'popularity',
  'createdAt',
] as const;

export type CsvColumn = (typeof CSV_COLUMNS)[number];

// Supported export formats. Right now we only emit CSV, but listing them as
// an enum makes it easy to add JSON/Excel later.
export enum ExportFormat {
  CSV = 'csv',
}

// Subject line for the email sent to a guest after their submission is approved.
// The actual transport is supplied by the EmailService implementation.
export const EMAIL_SUBJECTS = {
  GUEST_APPROVED:
    'Your CAS project submission has been approved - confirm your sponsor account',
} as const;
