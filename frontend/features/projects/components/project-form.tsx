"use client"

// Shared project create / edit form.
// Field names match backend CreateProjectDto / UpdateProjectDto /
// base-project-fields.dto.ts exactly. The sectioning here is a UI
// convenience and does not reflect any backend grouping.
//
// Usage:
//   <ProjectForm mode="create" onSubmit={async (v) => createProject(v)} />
//   <ProjectForm mode="edit" initialValues={p} onSubmit={async (v) => updateProject(id, v)} />

import { FormEvent, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  CRITICALITIES,
  DEGREE_TYPES,
  FREQUENCIES,
  RELEASE_STATES,
  STATUS_LIGHTS,
  type Criticality,
  type DegreeType,
  type Frequency,
  type ProjectFormInput,
  type ProjectSummary,
  type ProjectUpdateInput,
  type ReleaseState,
  type StatusLight,
} from "@/lib/api/projects"

type Mode = "create" | "edit"

// Internal form state: skillsRequired is held as a comma-separated string
// and split back into an array at submit time to match the backend's
// string[] contract. Boolean fields are stored as real booleans to avoid
// stray "true"/"false" strings.
type FormState = {
  name: string
  degreeType: DegreeType
  background: string
  objectives: string
  successMeasures: string
  portfolio: string
  category: string
  criticality: Criticality | ""
  reportingFrequency: Frequency | ""
  meetingFrequency: Frequency | ""
  skillsRequiredCsv: string
  resourceAvailability: string
  budgetAllocation: string
  governance: string
  intellectualProperty: string
  furtherInstructions: string
  sponsorVideoUrl: string
  sponsorDetails: string
  ipClauses: string
  correspondedResults: boolean
  external: boolean
  releaseWave: string
  tranches: string
  releaseState: ReleaseState | ""
  status: StatusLight | ""
  informedSponsor: boolean
  taken: boolean
  sponsorId: string
  instructorNotes: string
}

function toInitialState(p?: Partial<ProjectSummary>): FormState {
  return {
    name: p?.name ?? "",
    degreeType: (p?.degreeType as DegreeType) ?? "POSTGRADUATE",
    background: p?.background ?? "",
    objectives: p?.objectives ?? "",
    successMeasures: p?.successMeasures ?? "",
    portfolio: p?.portfolio ?? "",
    category: p?.category ?? "",
    criticality: (p?.criticality as Criticality) ?? "",
    reportingFrequency: (p?.reportingFrequency as Frequency) ?? "",
    meetingFrequency: (p?.meetingFrequency as Frequency) ?? "",
    skillsRequiredCsv: (p?.skillsRequired ?? []).join(", "),
    resourceAvailability: p?.resourceAvailability ?? "",
    budgetAllocation: p?.budgetAllocation ?? "",
    governance: p?.governance ?? "",
    intellectualProperty: p?.intellectualProperty ?? "",
    furtherInstructions: p?.furtherInstructions ?? "",
    sponsorVideoUrl: p?.sponsorVideoUrl ?? "",
    sponsorDetails: p?.sponsorDetails ?? "",
    ipClauses: p?.ipClauses ?? "",
    correspondedResults: Boolean(p?.correspondedResults),
    external: Boolean(p?.external),
    releaseWave: p?.releaseWave ?? "",
    tranches: p?.tranches ?? "",
    releaseState: (p?.releaseState as ReleaseState) ?? "",
    status: (p?.status as StatusLight) ?? "",
    informedSponsor: Boolean(p?.informedSponsor),
    taken: Boolean(p?.taken),
    sponsorId:
      typeof p?.sponsor === "string"
        ? p.sponsor
        : p?.sponsor && typeof p.sponsor === "object"
          ? p.sponsor._id
          : "",
    instructorNotes: p?.instructorNotes ?? "",
  }
}

// Convert form state into a backend DTO; empty strings are omitted so
// they don't overwrite existing stored values.
function stateToPayload(
  s: FormState,
  mode: Mode,
  canWriteInstructorNotes: boolean,
): ProjectFormInput | ProjectUpdateInput {
  const skills = s.skillsRequiredCsv
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
  const base: ProjectFormInput = {
    name: s.name.trim(),
    degreeType: s.degreeType,
    background: s.background.trim(),
    objectives: s.objectives.trim(),
    successMeasures: s.successMeasures.trim(),
  }
  // Include each optional field only when non-empty to preserve PATCH
  // partial-update semantics.
  if (s.portfolio.trim()) base.portfolio = s.portfolio.trim()
  if (s.category.trim()) base.category = s.category.trim()
  if (s.criticality) base.criticality = s.criticality
  if (s.reportingFrequency) base.reportingFrequency = s.reportingFrequency
  if (s.meetingFrequency) base.meetingFrequency = s.meetingFrequency
  if (skills.length > 0) base.skillsRequired = skills
  if (s.resourceAvailability.trim())
    base.resourceAvailability = s.resourceAvailability.trim()
  if (s.budgetAllocation.trim()) base.budgetAllocation = s.budgetAllocation.trim()
  if (s.governance.trim()) base.governance = s.governance.trim()
  if (s.intellectualProperty.trim())
    base.intellectualProperty = s.intellectualProperty.trim()
  if (s.furtherInstructions.trim())
    base.furtherInstructions = s.furtherInstructions.trim()
  if (s.sponsorVideoUrl.trim()) base.sponsorVideoUrl = s.sponsorVideoUrl.trim()
  if (s.sponsorDetails.trim()) base.sponsorDetails = s.sponsorDetails.trim()
  if (s.ipClauses.trim()) base.ipClauses = s.ipClauses.trim()
  if (s.correspondedResults) base.correspondedResults = true
  if (s.external) base.external = true
  if (s.releaseWave.trim()) base.releaseWave = s.releaseWave.trim()
  if (s.tranches.trim()) base.tranches = s.tranches.trim()
  if (s.releaseState) base.releaseState = s.releaseState
  if (s.status) base.status = s.status
  if (s.informedSponsor) base.informedSponsor = true
  if (s.taken) base.taken = true
  if (s.sponsorId.trim()) base.sponsorId = s.sponsorId.trim()

  if (mode === "edit" && canWriteInstructorNotes) {
    const notes = s.instructorNotes.trim()
    return { ...base, instructorNotes: notes || undefined }
  }
  return base
}

export type ProjectFormProps = {
  mode: Mode
  initialValues?: Partial<ProjectSummary>
  submitLabel?: string
  // Only admin/instructor may edit instructorNotes; other roles never see the section.
  canWriteInstructorNotes?: boolean
  // Only admins may assign a sponsor. The backend strips this on role mismatch,
  // but hiding it client-side avoids a confusing UX.
  canAssignSponsor?: boolean
  // Release wave / tranches / release state / health / informed / taken — admin ops.
  canEditReleaseTracking?: boolean
  onSubmit: (
    payload: ProjectFormInput | ProjectUpdateInput,
  ) => Promise<unknown>
  onCancel?: () => void
}

export function ProjectForm({
  mode,
  initialValues,
  submitLabel,
  canWriteInstructorNotes = false,
  canAssignSponsor = false,
  canEditReleaseTracking = false,
  onSubmit,
  onCancel,
}: ProjectFormProps) {
  const [state, setState] = useState<FormState>(() =>
    toInitialState(initialValues),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isRequiredMissing = useMemo(() => {
    return (
      !state.name.trim() ||
      !state.background.trim() ||
      !state.objectives.trim() ||
      !state.successMeasures.trim()
    )
  }, [state])

  function upd<K extends keyof FormState>(key: K, val: FormState[K]) {
    setState((prev) => ({ ...prev, [key]: val }))
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isRequiredMissing) return
    setSubmitting(true)
    setError(null)
    try {
      const payload = stateToPayload(state, mode, canWriteInstructorNotes)
      await onSubmit(payload)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save project right now.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="space-y-8" onSubmit={handleSubmit}>
      {/* Section 1: Basics */}
      <Section title="Basics" description="Required fields for every project.">
        <Grid2>
          <Labeled label="Project title" required>
            <Input
              value={state.name}
              onChange={(e) => upd("name", e.target.value)}
              required
            />
          </Labeled>
          <Labeled label="Degree type" required>
            <NativeSelect
              value={state.degreeType}
              onChange={(v) => upd("degreeType", v as DegreeType)}
              options={DEGREE_TYPES.map((x) => ({ value: x, label: x }))}
            />
          </Labeled>
        </Grid2>
        <Labeled label="Background" required>
          <Textarea
            rows={4}
            value={state.background}
            onChange={(e) => upd("background", e.target.value)}
            required
          />
        </Labeled>
        <Labeled label="Objectives" required>
          <Textarea
            rows={4}
            value={state.objectives}
            onChange={(e) => upd("objectives", e.target.value)}
            required
          />
        </Labeled>
        <Labeled label="Success measures" required>
          <Textarea
            rows={3}
            value={state.successMeasures}
            onChange={(e) => upd("successMeasures", e.target.value)}
            required
          />
        </Labeled>
      </Section>

      {/* Section 2: Classification / priority */}
      <Section
        title="Classification"
        description="Help us route the project correctly."
      >
        <Grid2>
          <Labeled label="Portfolio">
            <Input
              value={state.portfolio}
              onChange={(e) => upd("portfolio", e.target.value)}
            />
          </Labeled>
          <Labeled label="Category">
            <Input
              value={state.category}
              onChange={(e) => upd("category", e.target.value)}
            />
          </Labeled>
          <Labeled label="Criticality">
            <NativeSelect
              value={state.criticality}
              onChange={(v) => upd("criticality", v as Criticality | "")}
              options={[
                { value: "", label: "— unset —" },
                ...CRITICALITIES.map((x) => ({ value: x, label: x })),
              ]}
            />
          </Labeled>
          <Labeled label="External">
            <Toggle
              checked={state.external}
              onChange={(v) => upd("external", v)}
              label="Sponsored by an external organisation"
            />
          </Labeled>
        </Grid2>
      </Section>

      {/* Section 3: Delivery cadence */}
      <Section
        title="Delivery cadence"
        description="How often the team will report and meet."
      >
        <Grid2>
          <Labeled label="Reporting frequency">
            <NativeSelect
              value={state.reportingFrequency}
              onChange={(v) =>
                upd("reportingFrequency", v as Frequency | "")
              }
              options={[
                { value: "", label: "— unset —" },
                ...FREQUENCIES.map((x) => ({ value: x, label: x })),
              ]}
            />
          </Labeled>
          <Labeled label="Meeting frequency">
            <NativeSelect
              value={state.meetingFrequency}
              onChange={(v) => upd("meetingFrequency", v as Frequency | "")}
              options={[
                { value: "", label: "— unset —" },
                ...FREQUENCIES.map((x) => ({ value: x, label: x })),
              ]}
            />
          </Labeled>
        </Grid2>
        <Labeled
          label="Skills required"
          hint="Comma separated, e.g. React, Node.js, MongoDB"
        >
          <Input
            value={state.skillsRequiredCsv}
            onChange={(e) => upd("skillsRequiredCsv", e.target.value)}
          />
        </Labeled>
      </Section>

      {/* Section 4: Resources / governance */}
      <Section
        title="Resources & governance"
        description="Optional but helps reviewers understand context."
      >
        <Labeled label="Resource availability">
          <Textarea
            rows={3}
            value={state.resourceAvailability}
            onChange={(e) => upd("resourceAvailability", e.target.value)}
          />
        </Labeled>
        <Labeled label="Budget allocation">
          <Textarea
            rows={3}
            value={state.budgetAllocation}
            onChange={(e) => upd("budgetAllocation", e.target.value)}
          />
        </Labeled>
        <Labeled label="Governance">
          <Textarea
            rows={3}
            value={state.governance}
            onChange={(e) => upd("governance", e.target.value)}
          />
        </Labeled>
        <Labeled label="Intellectual property">
          <Textarea
            rows={3}
            value={state.intellectualProperty}
            onChange={(e) => upd("intellectualProperty", e.target.value)}
          />
        </Labeled>
        <Labeled label="IP clauses">
          <Textarea
            rows={3}
            value={state.ipClauses}
            onChange={(e) => upd("ipClauses", e.target.value)}
          />
        </Labeled>
        <Labeled label="Further instructions">
          <Textarea
            rows={3}
            value={state.furtherInstructions}
            onChange={(e) => upd("furtherInstructions", e.target.value)}
          />
        </Labeled>
      </Section>

      {/* Section 5: Sponsor details */}
      <Section
        title="Sponsor briefing"
        description="Optional sponsor-facing context and media."
      >
        <Grid2>
          <Labeled label="Sponsor video URL">
            <Input
              type="url"
              value={state.sponsorVideoUrl}
              onChange={(e) => upd("sponsorVideoUrl", e.target.value)}
            />
          </Labeled>
          <Labeled label="Corresponded results">
            <Toggle
              checked={state.correspondedResults}
              onChange={(v) => upd("correspondedResults", v)}
              label="Sponsor has shared prior results"
            />
          </Labeled>
        </Grid2>
        <Labeled label="Sponsor details">
          <Textarea
            rows={3}
            value={state.sponsorDetails}
            onChange={(e) => upd("sponsorDetails", e.target.value)}
          />
        </Labeled>
      </Section>

      {/* Section 6: Release / status — admins only (backend strips for sponsors). */}
      {canEditReleaseTracking ? (
        <Section
          title="Release tracking"
          description="Optional; usually set by admins."
        >
          <Grid2>
            <Labeled label="Release wave">
              <Input
                value={state.releaseWave}
                onChange={(e) => upd("releaseWave", e.target.value)}
              />
            </Labeled>
            <Labeled label="Tranches">
              <Input
                value={state.tranches}
                onChange={(e) => upd("tranches", e.target.value)}
              />
            </Labeled>
            <Labeled label="Release state">
              <NativeSelect
                value={state.releaseState}
                onChange={(v) => upd("releaseState", v as ReleaseState | "")}
                options={[
                  { value: "", label: "— unset —" },
                  ...RELEASE_STATES.map((x) => ({ value: x, label: x })),
                ]}
              />
            </Labeled>
            <Labeled label="Health status">
              <NativeSelect
                value={state.status}
                onChange={(v) => upd("status", v as StatusLight | "")}
                options={[
                  { value: "", label: "— unset —" },
                  ...STATUS_LIGHTS.map((x) => ({ value: x, label: x })),
                ]}
              />
            </Labeled>
            <Labeled label="Informed sponsor">
              <Toggle
                checked={state.informedSponsor}
                onChange={(v) => upd("informedSponsor", v)}
                label="Sponsor has been informed"
              />
            </Labeled>
            <Labeled label="Taken">
              <Toggle
                checked={state.taken}
                onChange={(v) => upd("taken", v)}
                label="Project already picked up by a team"
              />
            </Labeled>
          </Grid2>
        </Section>
      ) : null}

      {/* Admin-only: assignment + instructor notes */}
      {canAssignSponsor ? (
        <Section
          title="Admin overrides"
          description="Admin-only. Leave blank to keep the current sponsor / notes."
        >
          <Labeled
            label="Sponsor user id"
            hint="Paste the MongoDB _id of the sponsor user to (re)bind this project."
          >
            <Input
              value={state.sponsorId}
              onChange={(e) => upd("sponsorId", e.target.value)}
            />
          </Labeled>
        </Section>
      ) : null}
      {canWriteInstructorNotes ? (
        <Section
          title="Instructor notes"
          description="Only visible to admins / instructors."
        >
          <Textarea
            rows={4}
            value={state.instructorNotes}
            onChange={(e) => upd("instructorNotes", e.target.value)}
          />
        </Section>
      ) : null}

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="flex items-center gap-3 border-t border-border pt-4">
        <Button
          type="submit"
          disabled={submitting || isRequiredMissing}
        >
          {submitting
            ? "Saving..."
            : (submitLabel ?? (mode === "create" ? "Create" : "Save changes"))}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </Button>
        ) : null}
        {isRequiredMissing ? (
          <span className="text-xs text-muted-foreground">
            Fill in all required fields to enable the save button.
          </span>
        ) : null}
      </div>
    </form>
  )
}

// ===== Small presentational helpers (keep styling consistent, no extra deps) =====

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <h3 className="text-base font-semibold">{title}</h3>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function Grid2({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 md:grid-cols-2">{children}</div>
}

function Labeled({
  label,
  hint,
  required,
  children,
}: {
  label: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1 text-sm font-medium">
        {label}
        {required ? <span className="text-primary">*</span> : null}
      </Label>
      {children}
      {hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function NativeSelect({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-input"
      />
      <span className="text-muted-foreground">{label}</span>
    </label>
  )
}
