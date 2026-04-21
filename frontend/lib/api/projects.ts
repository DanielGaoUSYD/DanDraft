// Frontend client for the backend `projects` module. This layer only wraps
// HTTP; presentation concerns belong in the page components.

import { apiRequest, TOKEN_STORAGE_KEY } from './client';

// ===== Literal unions mirrored from backend enums =====
// Exposed as `as const` arrays so dropdowns can map over them and so both
// sides stay in lockstep.

export const LIFECYCLE_STATUSES = [
  'draft',
  'pending_guest_review',
  'pending_sponsor_confirmation',
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'released',
  'closed',
] as const;

/**
 * Admin PATCH lifecycle transitions from each state.
 * Keep in sync with backend `LIFECYCLE_TRANSITIONS` (projects.constants.ts).
 */
export const LIFECYCLE_ALLOWED_TRANSITIONS: Record<
  LifecycleStatus,
  readonly LifecycleStatus[]
> = {
  draft: ['submitted'],
  pending_guest_review: ['pending_sponsor_confirmation', 'rejected'],
  pending_sponsor_confirmation: ['submitted', 'rejected'],
  submitted: ['under_review', 'rejected', 'draft', 'closed'],
  under_review: ['approved', 'rejected', 'closed'],
  approved: ['released', 'closed'],
  rejected: ['draft', 'closed'],
  released: [],
  closed: ['draft'],
} as const;

/** Sponsor-submitted requests (mirror backend enums). */
export const LIFECYCLE_REQUEST_KINDS = [
  'withdraw_to_draft',
  'close',
] as const;
export type LifecycleRequestKind = (typeof LIFECYCLE_REQUEST_KINDS)[number];
export type LifecycleStatus = (typeof LIFECYCLE_STATUSES)[number];

export const RELEASE_STATES = ['Draft', 'Final'] as const;
export type ReleaseState = (typeof RELEASE_STATES)[number];

export const DEGREE_TYPES = ['UNDERGRADUATE', 'POSTGRADUATE'] as const;
export type DegreeType = (typeof DEGREE_TYPES)[number];

export const CRITICALITIES = ['Low', 'Medium', 'High'] as const;
export type Criticality = (typeof CRITICALITIES)[number];

export const FREQUENCIES = ['Weekly', 'Fortnightly', 'Monthly'] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const STATUS_LIGHTS = ['Green', 'Amber', 'Red'] as const;
export type StatusLight = (typeof STATUS_LIGHTS)[number];

// ===== Project summary / detail shape (detail has more fields but reuses the same type) =====

export type ProjectSummary = {
  _id: string;
  projectNo: number;
  name: string;
  popularity: number;
  degreeType: DegreeType;
  // List endpoints return an ObjectId string; the detail endpoint populates
  // it into { _id, email }. Callers should narrow via `typeof`.
  sponsor?: string | { _id: string; email: string } | null;
  createdBy?: string | null;
  informedSponsor: boolean;
  status: StatusLight;
  lifecycleStatus: LifecycleStatus;
  releaseState: ReleaseState;
  taken: boolean;
  external: boolean;
  background: string;
  objectives: string;
  successMeasures: string;
  criticality: Criticality;
  reportingFrequency: Frequency;
  meetingFrequency: Frequency;
  skillsRequired: string[];
  votes: { first: number; second: number; third: number };
  guestContact?: { name?: string; email: string } | null;

  // Optional fields that only appear on the detail endpoint; list responses
  // may omit them.
  portfolio?: string | null;
  category?: string | null;
  resourceAvailability?: string | null;
  budgetAllocation?: string | null;
  governance?: string | null;
  intellectualProperty?: string | null;
  furtherInstructions?: string | null;
  sponsorVideoUrl?: string | null;
  sponsorDetails?: string | null;
  ipClauses?: string | null;
  correspondedResults?: boolean | null;
  releaseWave?: string | null;
  tranches?: string | null;
  instructorNotes?: string | null;

  createdAt: string;
  updatedAt: string;
  // Soft-delete timestamp; admins see these rows only when
  // passing `includeDeleted=true`.
  deletedAt?: string | null;

  rejectionComment?: string | null;
  lifecycleRequests?: Array<{
    _id: string;
    kind: LifecycleRequestKind;
    requestedAt: string;
    sponsorNote?: string;
    status: 'pending' | 'approved' | 'rejected';
    resolvedAt?: string;
    adminNote?: string;
  }>;
};

export type ListResponse = {
  items: ProjectSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages?: number;
};

// ===== Read operations =====

// Mirrors backend ListProjectsDto. Field notes:
//   - lifecycleStatuses: comma-separated multi-value filter (e.g. the student
//     page fetches submitted/under_review/approved in one call).
//   - sponsorId: 'me' or a user id. Non-admins passing 'me' or their own id
//     is accepted; other values are silently ignored server-side.
//   - sort: supports createdAt / popularity / projectNo / name; '-' prefix
//     means descending.
//   - includeDeleted: admin-only; explicitly returns soft-deleted projects.
export type ListParams = {
  page?: number;
  pageSize?: number;
  lifecycleStatus?: LifecycleStatus;
  lifecycleStatuses?: string;
  releaseState?: ReleaseState;
  degreeType?: DegreeType;
  search?: string;
  sort?: string;
  sponsorId?: string;
  excludeSponsorId?: string;
  includeDeleted?: boolean;
  includeClosed?: boolean;
  needsAction?: boolean;
};

export function listProjects(params: ListParams = {}): Promise<ListResponse> {
  // Booleans can't flow through URLSearchParams cleanly; coerce to 'true'.
  // Everything else is passed through as-is.
  const { includeDeleted, includeClosed, needsAction, ...rest } = params;
  const query: Record<string, string | number | boolean | null | undefined> = {
    ...rest,
  };
  if (includeDeleted !== undefined) {
    query.includeDeleted = includeDeleted ? 'true' : undefined;
  }
  if (includeClosed !== undefined) {
    query.includeClosed = includeClosed ? 'true' : undefined;
  }
  if (needsAction !== undefined) {
    query.needsAction = needsAction ? 'true' : undefined;
  }
  return apiRequest<ListResponse>('/projects', { query });
}

export function getProject(id: string): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}`);
}

// ===== Guest submission (anonymous, no auth) =====

export type GuestSubmitInput = {
  name: string;
  degreeType: DegreeType;
  background: string;
  objectives: string;
  successMeasures: string;
  contact: { name?: string; email: string };
};

export function guestSubmitProject(
  input: GuestSubmitInput,
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>('/projects/guest-submissions', {
    method: 'POST',
    withAuth: false,
    body: input,
  });
}

// ===== Authenticated create / update =====
// Field names match backend CreateProjectDto / UpdateProjectDto /
// base-project-fields.dto.ts. All optional fields are surfaced here so the
// form can expose the full schema.

export type ProjectFormInput = {
  name: string;
  degreeType: DegreeType;
  background: string;
  objectives: string;
  successMeasures: string;

  portfolio?: string;
  category?: string;
  criticality?: Criticality;
  reportingFrequency?: Frequency;
  meetingFrequency?: Frequency;
  skillsRequired?: string[];
  resourceAvailability?: string;
  budgetAllocation?: string;
  governance?: string;
  intellectualProperty?: string;
  furtherInstructions?: string;
  sponsorVideoUrl?: string;
  sponsorDetails?: string;
  ipClauses?: string;
  correspondedResults?: boolean;
  external?: boolean;
  releaseWave?: string;
  tranches?: string;
  releaseState?: ReleaseState;
  status?: StatusLight;
  informedSponsor?: boolean;
  taken?: boolean;
  // Only honoured when an admin assigns a sponsor; ignored for other roles.
  sponsorId?: string;
};

export type ProjectUpdateInput = Partial<ProjectFormInput> & {
  instructorNotes?: string; // Editable by instructor/admin only.
};

export function createProject(
  input: ProjectFormInput,
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>('/projects', {
    method: 'POST',
    body: input,
  });
}

export function updateProject(
  id: string,
  patch: ProjectUpdateInput,
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}`, {
    method: 'PATCH',
    body: patch,
  });
}

// ===== Admin approval / lifecycle =====

// As of 2026-04-19 the approve-guest endpoint returns
// { project, sponsorProvisioning } instead of the raw project. Shape notes:
//   - null: guest had no contact email, or provisioning failed.
//   - { created: false }: an existing sponsor account was reused; no
//     temporary password is surfaced (we don't have the plaintext).
//   - { created: true, temporaryPassword }: a brand-new sponsor account was
//     created; the admin UI must display the password once.
export type SponsorProvisioning = {
  email: string;
  created: boolean;
  temporaryPassword?: string;
} | null;

export type ApproveGuestResponse = {
  project: ProjectSummary;
  sponsorProvisioning: SponsorProvisioning;
};

export function approveGuestSubmission(
  id: string,
): Promise<ApproveGuestResponse> {
  return apiRequest<ApproveGuestResponse>(`/projects/${id}/approve-guest`, {
    method: 'POST',
  });
}

export function confirmSponsor(
  id: string,
  sponsorId?: string,
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}/sponsor-confirm`, {
    method: 'POST',
    body: sponsorId ? { sponsorId } : {},
  });
}

/** Sponsor backs out of `pending_sponsor_confirmation` into `draft`. */
export function sponsorWithdrawToDraft(id: string): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(
    `/projects/${id}/sponsor-withdraw-to-draft`,
    { method: 'POST' },
  );
}

/** Draft → `submitted` (sponsor owner or admin). */
export function submitProjectForReview(id: string): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}/submit-for-review`, {
    method: 'POST',
  });
}

export function submitLifecycleRequest(
  id: string,
  body: { kind: LifecycleRequestKind; sponsorNote?: string },
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}/lifecycle-requests`, {
    method: 'POST',
    body,
  });
}

export function resolveLifecycleRequest(
  id: string,
  requestId: string,
  body: { approved: boolean; adminNote?: string },
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(
    `/projects/${id}/lifecycle-requests/${requestId}/resolve`,
    { method: 'POST', body },
  );
}

export function updateLifecycleStatus(
  id: string,
  dto: {
    lifecycleStatus?: LifecycleStatus;
    releaseState?: ReleaseState;
    rejectionComment?: string;
  },
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}/status`, {
    method: 'PATCH',
    body: dto,
  });
}

// ===== Soft delete / restore (admin only) =====

export function deleteProject(id: string): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}`, { method: 'DELETE' });
}

export function restoreProject(id: string): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${id}/restore`, {
    method: 'POST',
  });
}

// ===== Student voting =====

export function castVote(
  projectId: string,
  rank: 1 | 2 | 3,
): Promise<ProjectSummary> {
  return apiRequest<ProjectSummary>(`/projects/${projectId}/votes`, {
    method: 'POST',
    body: { rank },
  });
}

// ===== CSV export =====
// Backend streams text/csv directly; use native fetch to grab a blob and
// trigger a download. `apiRequest` would attempt JSON parsing which is
// unsuitable for non-JSON payloads.

const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api';

export async function downloadProjectsCsv(
  params: ListParams = {},
): Promise<void> {
  if (typeof window === 'undefined') return;
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    qs.set(k, String(v));
  }
  const url = `${apiBaseUrl}/projects/export${qs.toString() ? `?${qs}` : ''}`;
  const resp = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(text || `CSV export failed: HTTP ${resp.status}`);
  }
  const blob = await resp.blob();
  // Read filename from Content-Disposition, e.g.
  //   `attachment; filename="projects-2026..csv"`
  const dispo = resp.headers.get('content-disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(dispo);
  const filename = match?.[1] ?? `projects-${Date.now()}.csv`;
  const a = document.createElement('a');
  const blobUrl = URL.createObjectURL(blob);
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(blobUrl);
}
