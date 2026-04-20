"use client"

// Admin "edit any user" page: fetches /users/:id, renders a form exposing
// every profile field, and persists via PATCH /users/:id (admin endpoint).
// Role and status are editable, except admins cannot change their own.

import { useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2, Save } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ApiError } from "@/lib/api/client"
import { type UserRole } from "@/lib/api/auth"
import { useStoredUserId } from "@/lib/hooks/use-stored-session"
import {
  DELIVERY_MODES,
  GENDERS,
  MODE_OF_ATTENDANCE,
  USER_STATUSES,
  adminGetUser,
  adminUpdateUser,
  displayNameOf,
  type AdminUpdateUserInput,
  type Me,
} from "@/lib/api/users"

const ROLE_OPTIONS: UserRole[] = ["admin", "instructor", "sponsor", "student"]

export default function AdminUserEditPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()

  const [me, setMe] = useState<Me | null>(null)
  const [draft, setDraft] = useState<AdminUpdateUserInput>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  // Signed-in admin's id, used below to detect self-edits. Read via the
  // SSR-safe hook (null on server / first client render, then hydrates).
  const actorId = useStoredUserId()

  useEffect(() => {
    let cancelled = false
    // Load the target user. The async IIFE keeps setState calls out of the
    // effect body's synchronous path so we satisfy the hooks lint rule.
    void (async () => {
      setLoading(true)
      try {
        const u = await adminGetUser(id)
        if (cancelled) return
        setMe(u)
        setDraft(toDraft(u))
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load user.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const dirty = useMemo(() => {
    if (!me) return false
    return JSON.stringify(toDraft(me)) !== JSON.stringify(draft)
  }, [me, draft])

  const isSelf = Boolean(me && actorId && me._id === actorId)

  async function handleSave() {
    if (!me || !dirty) return
    setSaving(true)
    setFlash(null)
    try {
      const payload = buildPayload(me, draft, isSelf)
      const updated = await adminUpdateUser(me._id, payload)
      setMe(updated)
      setDraft(toDraft(updated))
      setFlash("User updated.")
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Save failed.",
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading && !me) {
    return (
      <div className="flex items-center gap-2 p-6 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading user…
      </div>
    )
  }

  if (error && !me) {
    return (
      <main className="p-6">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to users
        </Link>
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      </main>
    )
  }

  if (!me) return null

  // The currently selected role drives which profile card is rendered
  // (defaults to draft.role, then falls back to me.role).
  const effectiveRole = (draft.role ?? me.role) as UserRole

  return (
    <main className="flex-1 p-6">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to users
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.refresh()}>
              Refresh
            </Button>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-wrap items-center gap-4 p-6">
            <div>
              <h1 className="text-2xl font-semibold">{displayNameOf(me)}</h1>
              <p className="text-sm text-muted-foreground">{me.email}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="secondary">{me.role} (primary)</Badge>
                {(me.roles ?? [])
                  .filter((r) => r !== me.role)
                  .map((r) => (
                    <Badge key={r} variant="outline">
                      {r}
                    </Badge>
                  ))}
                {me.status ? <Badge variant="outline">{me.status}</Badge> : null}
                {isSelf ? <Badge>you</Badge> : null}
              </div>
            </div>
          </CardContent>
        </Card>

        {flash ? (
          <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {flash}
          </div>
        ) : null}

        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <TextField
              label="Name"
              value={draft.name ?? ""}
              onChange={(v) => setDraft((d) => ({ ...d, name: v }))}
            />
            <TextField
              label="Preferred name"
              value={draft.preferredName ?? ""}
              onChange={(v) => setDraft((d) => ({ ...d, preferredName: v }))}
            />
            <SelectField
              label="Gender"
              value={draft.gender ?? ""}
              onChange={(v) =>
                setDraft((d) => ({
                  ...d,
                  gender: (v || undefined) as AdminUpdateUserInput["gender"],
                }))
              }
              options={["", ...GENDERS]}
            />
            <SelectField
              label="Role"
              value={draft.role ?? ""}
              onChange={(v) =>
                setDraft((d) => ({
                  ...d,
                  role: (v || undefined) as UserRole,
                }))
              }
              options={["", ...ROLE_OPTIONS]}
              disabled={isSelf}
              hint={isSelf ? "You cannot change your own role." : undefined}
            />
            <SelectField
              label="Status"
              value={draft.status ?? ""}
              onChange={(v) =>
                setDraft((d) => ({
                  ...d,
                  status: (v || undefined) as AdminUpdateUserInput["status"],
                }))
              }
              options={["", ...USER_STATUSES]}
              disabled={isSelf}
              hint={isSelf ? "You cannot change your own status." : undefined}
            />
            {/* Full roles list. The primary role (selected above) is always
                included by the backend normaliser, but we pre-check it here
                so the UI doesn't look inconsistent. Admins editing their
                own account cannot uncheck the `admin` role. */}
            <div className="space-y-1.5 md:col-span-2">
              <Label>Additional roles</Label>
              <div className="flex flex-wrap gap-3 rounded-md border bg-muted/30 p-2 text-sm">
                {ROLE_OPTIONS.map((r) => {
                  const rolesDraft =
                    draft.roles ?? me.roles ?? [me.role]
                  const isPrimary = r === effectiveRole
                  const checked = rolesDraft.includes(r) || isPrimary
                  const lockOwnAdmin =
                    isSelf && r === "admin"
                  const disabled = isPrimary || lockOwnAdmin
                  return (
                    <label
                      key={r}
                      className={`inline-flex items-center gap-1.5 ${
                        disabled ? "opacity-80" : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) =>
                          setDraft((d) => {
                            const current =
                              d.roles ?? me.roles ?? [me.role]
                            const next = e.target.checked
                              ? Array.from(new Set([...current, r]))
                              : current.filter((x) => x !== r)
                            return { ...d, roles: next }
                          })
                        }
                      />
                      <span>
                        {r}
                        {isPrimary ? " (primary)" : ""}
                      </span>
                    </label>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Primary role is always included. Grant additional roles to
                let this user act in multiple capacities (e.g. an instructor
                who also sponsors projects).
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Pick the profile card based on the (possibly new) role. When the
            role has changed, the target profile is synchronised on save. */}
        {effectiveRole === "sponsor" ? (
          <SponsorAdminCard draft={draft} setDraft={setDraft} />
        ) : null}
        {effectiveRole === "student" ? (
          <StudentAdminCard draft={draft} setDraft={setDraft} />
        ) : null}
        {effectiveRole === "instructor" ? (
          <InstructorAdminCard draft={draft} setDraft={setDraft} />
        ) : null}
        {effectiveRole === "admin" ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              Admins have no role-specific profile fields.
            </CardContent>
          </Card>
        ) : null}

        <div className="flex items-center justify-end">
          <Button disabled={!dirty || saving} onClick={() => void handleSave()}>
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Save changes
          </Button>
        </div>
      </div>
    </main>
  )
}

// ===== Role-specific profile cards (admins see every field) =====

type DraftSetter = (fn: (d: AdminUpdateUserInput) => AdminUpdateUserInput) => void

function SponsorAdminCard({
  draft,
  setDraft,
}: {
  draft: AdminUpdateUserInput
  setDraft: DraftSetter
}) {
  const sp = draft.sponsorProfile ?? {}
  const upd = (patch: NonNullable<AdminUpdateUserInput["sponsorProfile"]>) =>
    setDraft((d) => ({
      ...d,
      sponsorProfile: { ...(d.sponsorProfile ?? {}), ...patch },
    }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sponsor profile</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <ReadOnly label="Sponsor #" value={sp.sponsorNo ?? "—"} />
        <TextField
          label="Sponsor category"
          value={sp.sponsorCategory ?? ""}
          onChange={(v) => upd({ sponsorCategory: v })}
        />
        <TextField
          label="Phone contact"
          value={sp.phoneContact ?? ""}
          onChange={(v) => upd({ phoneContact: v })}
        />
        <TextField
          label="Company"
          value={sp.company ?? ""}
          onChange={(v) => upd({ company: v })}
        />
        <TextField
          label="Programs supported"
          value={sp.programsSupported ?? ""}
          onChange={(v) => upd({ programsSupported: v })}
        />
        <TextField
          label="Tranches"
          value={sp.tranches ?? ""}
          onChange={(v) => upd({ tranches: v })}
        />
        <TextField
          label="Corporate logo URL"
          value={sp.corporateLogo ?? ""}
          onChange={(v) => upd({ corporateLogo: v })}
        />
        <TextField
          label="Project brief URL"
          value={sp.projectBrief ?? ""}
          onChange={(v) => upd({ projectBrief: v })}
        />
        <TextField
          label="Received video URL"
          value={sp.receivedVideo ?? ""}
          onChange={(v) => upd({ receivedVideo: v })}
        />
        <TextField
          label="Last contact (ISO date)"
          value={sp.lastContact ?? ""}
          onChange={(v) => upd({ lastContact: v })}
          placeholder="2026-04-19T10:00:00Z"
        />
        <div className="flex items-center gap-2 md:col-span-2">
          <input
            id="takenExitSurvey"
            type="checkbox"
            checked={Boolean(sp.takenExitSurvey)}
            onChange={(e) => upd({ takenExitSurvey: e.target.checked })}
            className="h-4 w-4 rounded border-input"
          />
          <Label htmlFor="takenExitSurvey" className="text-sm font-normal">
            Taken exit survey
          </Label>
        </div>
        <TextAreaField
          label="Message to sponsor"
          value={sp.messageToSponsor ?? ""}
          onChange={(v) => upd({ messageToSponsor: v })}
          full
        />
        <TextAreaField
          label="Admin notes"
          value={sp.notes ?? ""}
          onChange={(v) => upd({ notes: v })}
          full
        />
      </CardContent>
    </Card>
  )
}

function StudentAdminCard({
  draft,
  setDraft,
}: {
  draft: AdminUpdateUserInput
  setDraft: DraftSetter
}) {
  const sp = draft.studentProfile ?? {}
  const upd = (patch: NonNullable<AdminUpdateUserInput["studentProfile"]>) =>
    setDraft((d) => ({
      ...d,
      studentProfile: { ...(d.studentProfile ?? {}), ...patch },
    }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Student profile</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <TextField
          label="Unikey"
          value={sp.unikey ?? ""}
          onChange={(v) => upd({ unikey: v })}
        />
        <TextField
          label="Class"
          value={sp.class ?? ""}
          onChange={(v) => upd({ class: v })}
        />
        <SelectField
          label="Delivery mode"
          value={sp.deliveryMode ?? ""}
          onChange={(v) =>
            upd({ deliveryMode: (v || undefined) as typeof sp.deliveryMode })
          }
          options={["", ...DELIVERY_MODES]}
        />
        <SelectField
          label="Mode of attendance"
          value={sp.modeOfAttendance ?? ""}
          onChange={(v) =>
            upd({
              modeOfAttendance: (v || undefined) as typeof sp.modeOfAttendance,
            })
          }
          options={["", ...MODE_OF_ATTENDANCE]}
        />
        <NumberField
          label="WAM"
          value={sp.wam}
          onChange={(v) => upd({ wam: v })}
        />
        <TextField
          label="Team"
          value={sp.team ?? ""}
          onChange={(v) => upd({ team: v })}
        />
        <TextAreaField
          label="Matchmaking survey"
          value={sp.matchmakingSurvey ?? ""}
          onChange={(v) => upd({ matchmakingSurvey: v })}
          full
        />
        <ReadOnly
          label="Attendance taken"
          value={sp.attendanceTaken ?? "—"}
          hint="Managed by attendance module (pending)."
        />
        <ReadOnly
          label="Attendance count"
          value={sp.attendanceCount ?? "—"}
          hint="Managed by attendance module (pending)."
        />
        <ReadOnly
          label="Temp check count"
          value={sp.tempCheckCount ?? "—"}
          hint="Managed by attendance module (pending)."
        />
      </CardContent>
    </Card>
  )
}

function InstructorAdminCard({
  draft,
  setDraft,
}: {
  draft: AdminUpdateUserInput
  setDraft: DraftSetter
}) {
  const ip = draft.instructorProfile ?? {}
  const upd = (patch: NonNullable<AdminUpdateUserInput["instructorProfile"]>) =>
    setDraft((d) => ({
      ...d,
      instructorProfile: { ...(d.instructorProfile ?? {}), ...patch },
    }))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Instructor profile</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-2">
        <TextField
          label="Team"
          value={ip.team ?? ""}
          onChange={(v) => upd({ team: v })}
        />
        <TextField
          label="Breakout room"
          value={ip.breakoutRoom ?? ""}
          onChange={(v) => upd({ breakoutRoom: v })}
        />
      </CardContent>
    </Card>
  )
}

// ===== Reusable primitives =====

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | undefined
  onChange: (v: number | undefined) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type="number"
        value={value ?? ""}
        onChange={(e) => {
          const v = e.target.value
          onChange(v === "" ? undefined : Number(v))
        }}
      />
    </div>
  )
}

function TextAreaField({
  label,
  value,
  onChange,
  full,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  full?: boolean
}) {
  return (
    <div className={full ? "md:col-span-2 space-y-1.5" : "space-y-1.5"}>
      <Label>{label}</Label>
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
      />
    </div>
  )
}

function SelectField({
  label,
  value,
  onChange,
  options,
  disabled,
  hint,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: readonly string[]
  disabled?: boolean
  hint?: string
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-60"
      >
        {options.map((opt) => (
          <option key={opt || "__empty__"} value={opt}>
            {opt === "" ? "— unset —" : opt}
          </option>
        ))}
      </select>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function ReadOnly({
  label,
  value,
  hint,
}: {
  label: string
  value: string | number | undefined
  hint?: string
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <p className="text-sm text-foreground/90">
        {value === undefined || value === "" ? "—" : String(value)}
      </p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

// ===== Helpers: initial draft + payload assembly =====

function toDraft(u: Me): AdminUpdateUserInput {
  return {
    name: u.name ?? "",
    preferredName: u.preferredName ?? "",
    gender: u.gender,
    status: u.status,
    role: u.role,
    // Clone so edits to the draft do not mutate the original Me reference
    // (which backs the dirty check).
    roles: [...(u.roles ?? [u.role])],
    studentProfile: { ...(u.studentProfile ?? {}) },
    sponsorProfile: { ...(u.sponsorProfile ?? {}) },
    instructorProfile: { ...(u.instructorProfile ?? {}) },
  }
}

function buildPayload(
  original: Me,
  draft: AdminUpdateUserInput,
  isSelf: boolean,
): AdminUpdateUserInput {
  const payload: AdminUpdateUserInput = {}
  if ((draft.name ?? "") !== (original.name ?? ""))
    payload.name = draft.name ?? ""
  if ((draft.preferredName ?? "") !== (original.preferredName ?? ""))
    payload.preferredName = draft.preferredName ?? ""
  if (draft.gender !== original.gender) payload.gender = draft.gender
  if (!isSelf) {
    if (draft.role !== original.role) payload.role = draft.role
    if (draft.status !== original.status) payload.status = draft.status
  }

  // Send roles only when the draft actually differs from the stored list.
  // Compare as sorted JSON so checkbox order doesn't generate noisy PATCHes.
  const originalRoles = [...(original.roles ?? [original.role])].sort()
  const nextRoles = [...(draft.roles ?? originalRoles)].sort()
  if (JSON.stringify(originalRoles) !== JSON.stringify(nextRoles)) {
    // Drop the primary role from the diff check but always include it in
    // the request so the backend accepts the payload (self-edits that
    // attempt to remove ADMIN are rejected there too).
    const effectiveRole = (isSelf ? original.role : draft.role ?? original.role)
    const out = Array.from(new Set([effectiveRole, ...(draft.roles ?? [])]))
    payload.roles = out
  }

  const effectiveRole = draft.role ?? original.role
  // Only send the profile matching the current role to avoid accidentally
  // overwriting the other two role sub-documents with stale draft data.
  if (effectiveRole === "sponsor" && draft.sponsorProfile) {
    payload.sponsorProfile = stripEmpty(draft.sponsorProfile)
  }
  if (effectiveRole === "student" && draft.studentProfile) {
    payload.studentProfile = stripEmpty(draft.studentProfile)
  }
  if (effectiveRole === "instructor" && draft.instructorProfile) {
    payload.instructorProfile = stripEmpty(draft.instructorProfile)
  }

  return payload
}

function stripEmpty<T extends Record<string, unknown>>(obj: T): Partial<T> {
  // Drop empty strings and undefined values so untouched inputs don't
  // clobber the stored value. Keep legitimate zero-ish values such as
  // `false`, `0`, or a sponsorNo of 0.
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue
    if (typeof v === "string" && v.trim() === "") continue
    out[k] = v
  }
  return out as Partial<T>
}
