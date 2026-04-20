"use client"

// Shared project detail view. All three roles (admin / sponsor / student)
// render this component; the action affordances are driven by
// viewerRole + ownership:
//   - admin: may change lifecycle / release state and edit every field.
//   - sponsor (owner + editable lifecycle state): can edit, sees full fields.
//   - student: read-only + three-slot vote.
// The component owns its own data fetching and loading/error states;
// callers only need to supply `id` and `viewerRole`.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Loader2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ApiError } from "@/lib/api/client"
import { useStoredUserId } from "@/lib/hooks/use-stored-session"
import {
  LIFECYCLE_STATUSES,
  RELEASE_STATES,
  castVote,
  deleteProject,
  getProject,
  restoreProject,
  updateLifecycleStatus,
  updateProject,
  type LifecycleStatus,
  type ProjectSummary,
  type ProjectUpdateInput,
  type ReleaseState,
} from "@/lib/api/projects"
import { useRouter } from "next/navigation"
import { ProjectForm } from "./project-form"

export type ViewerRole = "admin" | "sponsor" | "student" | "instructor"

type Props = {
  projectId: string
  viewerRole: ViewerRole
  // Where the "Back" link should navigate; set by the parent per role.
  backHref: string
}

// Mirrors backend SPONSOR_EDITABLE_STATUSES (projects.constants.ts).
// The backend is authoritative: sponsors may edit their own projects while
// in draft / submitted / under_review. Other states (pending_* / approved /
// rejected / released) are locked by the server-side state machine.
const SPONSOR_EDITABLE_STATES: readonly LifecycleStatus[] = [
  "draft",
  "submitted",
  "under_review",
]

const STATUS_STYLES: Record<LifecycleStatus, string> = {
  draft: "bg-slate-100 text-slate-800",
  pending_guest_review: "bg-amber-100 text-amber-800",
  pending_sponsor_confirmation: "bg-amber-100 text-amber-800",
  submitted: "bg-blue-100 text-blue-800",
  under_review: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  released: "bg-emerald-100 text-emerald-800",
}

export function ProjectDetail({ projectId, viewerRole, backHref }: Props) {
  const router = useRouter()
  const [project, setProject] = useState<ProjectSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  // Signed-in user id, used to decide ownership. SSR-safe hook: null on
  // server / first client render, real value after hydration.
  const userId = useStoredUserId()
  // Bumped by the Refresh button and by mutations (restore) to force a
  // re-fetch without routing through a memoized callback.
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    // Async IIFE keeps every setState inside async code rather than running
    // synchronously in the effect body (satisfies the hooks lint rule).
    void (async () => {
      setLoading(true)
      try {
        const data = await getProject(projectId)
        if (cancelled) return
        setProject(data)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load project",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [projectId, reloadNonce])

  // Detail endpoint populates `sponsor` into { _id, email }; list endpoints
  // return an ObjectId string. Handle both when extracting id / email.
  const sponsorId = useMemo<string | null>(() => {
    if (!project?.sponsor) return null
    if (typeof project.sponsor === "string") return project.sponsor
    return project.sponsor._id ?? null
  }, [project])

  const sponsorEmail = useMemo<string | null>(() => {
    if (!project?.sponsor) return null
    if (typeof project.sponsor === "object") return project.sponsor.email ?? null
    return null
  }, [project])

  // Whether the current user is this project's sponsor.
  const isOwner = useMemo(() => {
    if (!project || !userId) return false
    return viewerRole === "sponsor" && sponsorId === userId
  }, [project, userId, viewerRole, sponsorId])

  const canEdit = useMemo(() => {
    if (!project) return false
    if (viewerRole === "admin") return true
    if (isOwner && SPONSOR_EDITABLE_STATES.includes(project.lifecycleStatus))
      return true
    return false
  }, [project, viewerRole, isOwner])

  const canChangeLifecycle = viewerRole === "admin"
  const canVote = viewerRole === "student"

  async function handleSaveEdit(
    payload: ProjectUpdateInput,
  ): Promise<void> {
    const updated = await updateProject(projectId, payload)
    setProject(updated)
    setFlash(`Saved changes to #${updated.projectNo}.`)
    setEditing(false)
  }

  async function handleLifecycle(
    next: LifecycleStatus | ReleaseState,
    field: "lifecycleStatus" | "releaseState",
  ) {
    if (!project) return
    setBusy(field)
    setFlash(null)
    try {
      const updated = await updateLifecycleStatus(projectId, {
        [field]: next,
      } as never)
      setProject(updated)
      setFlash(`Updated ${field} to ${next}.`)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : `Failed to update ${field}`,
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleDelete() {
    if (!project) return
    if (
      !window.confirm(
        `Soft-delete project #${project.projectNo} "${project.name}"? It will disappear from normal lists but can be restored.`,
      )
    ) {
      return
    }
    setBusy("delete")
    setFlash(null)
    try {
      await deleteProject(project._id)
      // Navigate back to the list after delete; staying on the detail page
      // would show the "deleted" banner, but the list view is more intuitive.
      router.push(backHref)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Delete failed",
      )
      setBusy(null)
    }
  }

  async function handleRestore() {
    if (!project) return
    setBusy("restore")
    setFlash(null)
    try {
      const updated = await restoreProject(project._id)
      setProject(updated)
      setFlash(`Restored #${updated.projectNo}.`)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Restore failed",
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleVote(rank: 1 | 2 | 3) {
    if (!project) return
    setBusy(`vote-${rank}`)
    setFlash(null)
    try {
      const updated = await castVote(project._id, rank)
      setProject(updated)
      setFlash(`Voted ${rank} preference.`)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Vote failed",
      )
    } finally {
      setBusy(null)
    }
  }

  if (loading && !project) {
    return (
      <div className="flex items-center gap-2 p-6 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading project...
      </div>
    )
  }

  if (error && !project) {
    return (
      <div className="p-6">
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
        <Link href={backHref}>
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </Link>
      </div>
    )
  }

  if (!project) return null

  if (editing) {
    return (
      <main className="flex-1 p-6">
        <div className="mb-4 flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Cancel edit
          </Button>
          <h1 className="text-xl font-semibold">
            Edit #{project.projectNo} &middot; {project.name}
          </h1>
        </div>
        <ProjectForm
          mode="edit"
          initialValues={project}
          canAssignSponsor={viewerRole === "admin"}
          canWriteInstructorNotes={
            viewerRole === "admin" || viewerRole === "instructor"
          }
          onSubmit={handleSaveEdit}
          onCancel={() => setEditing(false)}
          submitLabel="Save changes"
        />
      </main>
    )
  }

  return (
    <main className="flex-1 space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
          <h1 className="text-2xl font-semibold">
            #{project.projectNo} &middot; {project.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={STATUS_STYLES[project.lifecycleStatus]}>
              {project.lifecycleStatus}
            </Badge>
            <Badge variant="secondary">{project.degreeType}</Badge>
            <Badge variant="outline">{project.releaseState}</Badge>
            <Badge variant="outline">health: {project.status}</Badge>
            {project.external ? <Badge variant="outline">external</Badge> : null}
            {project.taken ? <Badge variant="outline">taken</Badge> : null}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            disabled={loading}
          >
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          {canEdit && !project.deletedAt ? (
            <Button size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
          ) : null}
          {viewerRole === "admin" && project.deletedAt ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void handleRestore()}
              disabled={busy === "restore"}
            >
              {busy === "restore" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="mr-2 h-4 w-4" />
              )}
              Restore
            </Button>
          ) : null}
          {viewerRole === "admin" && !project.deletedAt ? (
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => void handleDelete()}
              disabled={busy === "delete"}
            >
              {busy === "delete" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {project.deletedAt ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          This project was soft-deleted on{" "}
          {new Date(project.deletedAt).toLocaleString()}. Normal lists hide it;
          admins can restore it with the button above.
        </div>
      ) : null}

      {flash ? (
        <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          {flash}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      {/* Admin-only: lifecycle / release-state controls */}
      {canChangeLifecycle ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Workflow controls</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Lifecycle status
              </label>
              <select
                value={project.lifecycleStatus}
                disabled={busy === "lifecycleStatus"}
                onChange={(e) =>
                  void handleLifecycle(
                    e.target.value as LifecycleStatus,
                    "lifecycleStatus",
                  )
                }
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {LIFECYCLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Backend enforces the legal transition graph; illegal jumps
                return 400.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Release state
              </label>
              <select
                value={project.releaseState}
                disabled={busy === "releaseState"}
                onChange={(e) =>
                  void handleLifecycle(
                    e.target.value as ReleaseState,
                    "releaseState",
                  )
                }
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {RELEASE_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Student-only: vote */}
      {canVote ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cast your preference</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Star className="h-3.5 w-3.5" /> Popularity {project.popularity}{" "}
              (1st {project.votes.first} / 2nd {project.votes.second} / 3rd{" "}
              {project.votes.third})
            </div>
            <div className="flex gap-2">
              {([1, 2, 3] as const).map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant="outline"
                  onClick={() => void handleVote(r)}
                  disabled={busy === `vote-${r}`}
                >
                  {busy === `vote-${r}` ? (
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                  ) : null}
                  Vote {r === 1 ? "1st" : r === 2 ? "2nd" : "3rd"}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Body: field display */}
      <div className="grid gap-4 lg:grid-cols-2">
        <FieldCard title="Background" text={project.background} />
        <FieldCard title="Objectives" text={project.objectives} />
        <FieldCard title="Success measures" text={project.successMeasures} />
        <FieldCard
          title="Criticality & cadence"
          rows={[
            ["Criticality", project.criticality],
            ["Reporting frequency", project.reportingFrequency],
            ["Meeting frequency", project.meetingFrequency],
            [
              "Skills required",
              project.skillsRequired?.length
                ? project.skillsRequired.join(", ")
                : "—",
            ],
          ]}
        />
        <FieldCard
          title="Classification"
          rows={[
            ["Portfolio", project.portfolio ?? "—"],
            ["Category", project.category ?? "—"],
            ["Release wave", project.releaseWave ?? "—"],
            ["Tranches", project.tranches ?? "—"],
          ]}
        />
        <FieldCard
          title="Resources & governance"
          rows={[
            ["Resource availability", project.resourceAvailability ?? "—"],
            ["Budget allocation", project.budgetAllocation ?? "—"],
            ["Governance", project.governance ?? "—"],
            ["Intellectual property", project.intellectualProperty ?? "—"],
            ["IP clauses", project.ipClauses ?? "—"],
            ["Further instructions", project.furtherInstructions ?? "—"],
          ]}
        />
        <FieldCard
          title="Sponsor briefing"
          rows={[
            ["Sponsor details", project.sponsorDetails ?? "—"],
            ["Sponsor video URL", project.sponsorVideoUrl ?? "—"],
            [
              "Corresponded results",
              project.correspondedResults ? "yes" : "no",
            ],
          ]}
        />
        {/* Sponsor info: visible to all roles. Students only see the email,
            not the ObjectId. */}
        <FieldCard
          title="Sponsor"
          rows={
            viewerRole === "student"
              ? [["Sponsor", sponsorEmail ?? "Not yet assigned"]]
              : [
                  ["Sponsor email", sponsorEmail ?? "—"],
                  ["Sponsor user id", sponsorId ?? "—"],
                  ["Created by", project.createdBy ?? "—"],
                  [
                    "Guest contact",
                    project.guestContact?.email
                      ? `${project.guestContact.name ?? ""} <${project.guestContact.email}>`
                      : "—",
                  ],
                  ["Informed sponsor", project.informedSponsor ? "yes" : "no"],
                ]
          }
        />

        {/* Admin/instructor only: instructor notes */}
        {viewerRole === "admin" || viewerRole === "instructor" ? (
          <FieldCard
            title="Instructor notes"
            text={project.instructorNotes ?? "—"}
          />
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        Last updated {new Date(project.updatedAt).toLocaleString()} &middot;
        created {new Date(project.createdAt).toLocaleString()}
      </p>
    </main>
  )
}

function FieldCard({
  title,
  text,
  rows,
}: {
  title: string
  text?: string
  rows?: Array<[string, string | number | null | undefined]>
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {text !== undefined ? (
          <p className="whitespace-pre-wrap break-words text-sm text-foreground/90">
            {text || "—"}
          </p>
        ) : null}
        {rows ? (
          <dl className="grid gap-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[160px_1fr] gap-2">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words">{v ?? "—"}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </CardContent>
    </Card>
  )
}
