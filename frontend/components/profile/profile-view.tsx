"use client"

// Shared My Profile page component:
//   - Header: avatar placeholder + display name + role badge.
//   - General info card: name / preferredName / gender (meaningful for
//     student/sponsor and still surfaced for instructor/admin).
//   - Role-specific card: renders role-appropriate fields (self-editable
//     fields use inputs, system/admin-managed fields render read-only).
//   - Footer: Change password link that navigates to the dedicated page.
//
// Design principles:
//   1) All fields managed by the system/admin are read-only
//      (`readOnlyFields` keys correspond to raw `Me` data).
//   2) Empty values render as "—" so layout cells are never blank.
//   3) The Save button is disabled unless the draft is dirty, avoiding
//      no-op requests.

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { KeyRound, Loader2, Save, User } from "lucide-react"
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
import { Separator } from "@/components/ui/separator"
import { ApiError } from "@/lib/api/client"
import { NAME_STORAGE_KEY, type UserRole } from "@/lib/api/auth"
import {
  GENDERS,
  displayNameOf,
  getMe,
  updateMe,
  type Me,
  type UpdateMeInput,
} from "@/lib/api/users"

type Props = {
  role: UserRole
  // Change-password page path, typically `/<role>/profile/change-password`.
  changePasswordHref: string
}

export function ProfileView({ role, changePasswordHref }: Props) {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Local draft state for the editable form; synced back to `me` on save.
  const [draft, setDraft] = useState<UpdateMeInput>({})
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    // `loading` is already `true` and `loadError` is already `null` in their
    // initial useState calls, so no sync setState is needed before the fetch
    // — removing those also keeps us clear of
    // `react-hooks/set-state-in-effect`. All downstream state writes happen
    // inside the promise callbacks, i.e. async code.
    getMe()
      .then((u) => {
        if (cancelled) return
        setMe(u)
        setDraft(toInitialDraft(u))
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load your profile.",
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const dirty = useMemo(() => {
    if (!me) return false
    const base = toInitialDraft(me)
    return JSON.stringify(base) !== JSON.stringify(draft)
  }, [me, draft])

  async function handleSave() {
    if (!dirty || !me) return
    setSaving(true)
    setFlash(null)
    try {
      const payload = buildPayload(role, draft)
      const updated = await updateMe(payload)
      setMe(updated)
      setDraft(toInitialDraft(updated))
      setFlash("Profile updated.")
      // Sync the updated display name back to localStorage so the sidebar
      // and welcome copy pick up the change.
      if (typeof window !== "undefined") {
        const displayName =
          updated.preferredName || updated.name || ""
        if (displayName) {
          window.localStorage.setItem(NAME_STORAGE_KEY, displayName)
        } else {
          window.localStorage.removeItem(NAME_STORAGE_KEY)
        }
      }
      // Notify client components that read getStoredName() (e.g. admin
      // dashboard) so they can refresh their cached copy.
      router.refresh()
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
        Loading your profile...
      </div>
    )
  }

  if (loadError && !me) {
    return (
      <main className="p-6">
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      </main>
    )
  }

  if (!me) return null

  const displayName = displayNameOf(me)

  return (
    <main className="flex-1 p-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header overview */}
        <Card>
          <CardContent className="flex flex-wrap items-center gap-4 p-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <User className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-2xl font-semibold">{displayName}</h1>
              <p className="truncate text-sm text-muted-foreground">
                {me.email}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{me.role}</Badge>
                {/* Show any additional roles the admin has granted, so a
                    sponsor-who-also-instructs can see their full access at
                    a glance without asking. */}
                {(me.roles ?? [])
                  .filter((r) => r !== me.role)
                  .map((r) => (
                    <Badge key={r} variant="outline">
                      {r}
                    </Badge>
                  ))}
                {me.status ? <Badge variant="outline">{me.status}</Badge> : null}
              </div>
            </div>
            <Link href={changePasswordHref}>
              <Button variant="outline" size="sm">
                <KeyRound className="mr-2 h-4 w-4" />
                Change password
              </Button>
            </Link>
          </CardContent>
        </Card>

        {flash ? (
          <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {flash}
          </div>
        ) : null}

        {/* General editable info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Personal information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input
                value={draft.name ?? ""}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, name: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Preferred name</Label>
              <Input
                value={draft.preferredName ?? ""}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, preferredName: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <select
                value={draft.gender ?? ""}
                onChange={(e) =>
                  setDraft((d) => ({
                    ...d,
                    gender: (e.target.value || undefined) as
                      | UpdateMeInput["gender"]
                      | undefined,
                  }))
                }
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="">— unset —</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <ReadOnlyField label="Email" value={me.email} hint="Contact an admin to change your login email." />
          </CardContent>
        </Card>

        {/* Role-specific card */}
        {role === "sponsor" ? <SponsorProfileCard me={me} draft={draft} setDraft={setDraft} /> : null}
        {role === "student" ? <StudentProfileCard me={me} /> : null}
        {role === "instructor" ? <InstructorProfileCard me={me} /> : null}

        <Separator />

        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Last updated{" "}
            {me.updatedAt ? new Date(me.updatedAt).toLocaleString() : "—"}
          </p>
          <Button onClick={() => void handleSave()} disabled={!dirty || saving}>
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

// ===== Role-specific sub-cards (one per role) =====

function SponsorProfileCard({
  me,
  draft,
  setDraft,
}: {
  me: Me
  draft: UpdateMeInput
  setDraft: (fn: (d: UpdateMeInput) => UpdateMeInput) => void
}) {
  const sp = draft.sponsorProfile ?? {}
  const serverSp = me.sponsorProfile ?? {}
  const update = (
    patch: NonNullable<UpdateMeInput["sponsorProfile"]>,
  ) => setDraft((d) => ({ ...d, sponsorProfile: { ...(d.sponsorProfile ?? {}), ...patch } }))

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sponsor details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Phone contact</Label>
            <Input
              value={sp.phoneContact ?? ""}
              onChange={(e) => update({ phoneContact: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Company</Label>
            <Input
              value={sp.company ?? ""}
              onChange={(e) => update({ company: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Corporate logo URL</Label>
            <Input
              type="url"
              placeholder="https://..."
              value={sp.corporateLogo ?? ""}
              onChange={(e) => update({ corporateLogo: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Paste a public image URL for now; file upload is not wired yet.
            </p>
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label>Project brief URL</Label>
            <Input
              type="url"
              placeholder="https://..."
              value={sp.projectBrief ?? ""}
              onChange={(e) => update({ projectBrief: e.target.value })}
            />
          </div>
          <div className="flex items-center gap-2 md:col-span-2">
            <input
              id="takenExitSurvey"
              type="checkbox"
              checked={Boolean(sp.takenExitSurvey)}
              onChange={(e) => update({ takenExitSurvey: e.target.checked })}
              className="h-4 w-4 rounded border-input"
            />
            <Label htmlFor="takenExitSurvey" className="text-sm font-normal">
              I have completed the exit survey
            </Label>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Managed by admin</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <ReadOnlyField label="Sponsor #" value={fmt(serverSp.sponsorNo)} />
          <ReadOnlyField label="Sponsor category" value={fmt(serverSp.sponsorCategory)} />
          <ReadOnlyField label="Programs supported" value={fmt(serverSp.programsSupported)} />
          <ReadOnlyField label="Tranches" value={fmt(serverSp.tranches)} />
          <ReadOnlyField label="Received video" value={fmt(serverSp.receivedVideo)} />
          <ReadOnlyField
            label="Last contact"
            value={serverSp.lastContact ? new Date(serverSp.lastContact).toLocaleString() : "—"}
          />
          <ReadOnlyField
            label="Message from admin"
            value={fmt(serverSp.messageToSponsor)}
            full
          />
          <ReadOnlyField label="Admin notes" value={fmt(serverSp.notes)} full />
        </CardContent>
      </Card>
    </>
  )
}

function StudentProfileCard({ me }: { me: Me }) {
  const sp = me.studentProfile ?? {}
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Student details</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        <ReadOnlyField label="Unikey" value={fmt(sp.unikey)} />
        <ReadOnlyField label="Class" value={fmt(sp.class)} />
        <ReadOnlyField label="Delivery mode" value={fmt(sp.deliveryMode)} />
        <ReadOnlyField label="Mode of attendance" value={fmt(sp.modeOfAttendance)} />
        <ReadOnlyField label="WAM" value={fmt(sp.wam)} />
        <ReadOnlyField label="Team" value={fmt(sp.team)} />
        <ReadOnlyField label="Matchmaking survey" value={fmt(sp.matchmakingSurvey)} full />
        <ReadOnlyField label="Attendance taken" value={fmt(sp.attendanceTaken)} />
        <ReadOnlyField label="Attendance count" value={fmt(sp.attendanceCount)} />
        <ReadOnlyField label="Temp check count" value={fmt(sp.tempCheckCount)} />
      </CardContent>
    </Card>
  )
}

function InstructorProfileCard({ me }: { me: Me }) {
  const ip = me.instructorProfile ?? {}
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Instructor details</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 md:grid-cols-2">
        <ReadOnlyField label="Team" value={fmt(ip.team)} />
        <ReadOnlyField label="Breakout room" value={fmt(ip.breakoutRoom)} />
      </CardContent>
    </Card>
  )
}

// ===== Helpers =====

function ReadOnlyField({
  label,
  value,
  hint,
  full,
}: {
  label: string
  value: string
  hint?: string
  full?: boolean
}) {
  return (
    <div className={full ? "md:col-span-2 space-y-1" : "space-y-1"}>
      <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <p className="text-sm text-foreground/90 whitespace-pre-wrap break-words">
        {value}
      </p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function fmt(v: unknown): string {
  if (v === undefined || v === null || v === "") return "—"
  if (typeof v === "boolean") return v ? "yes" : "no"
  return String(v)
}

function toInitialDraft(u: Me): UpdateMeInput {
  return {
    name: u.name ?? "",
    preferredName: u.preferredName ?? "",
    gender: u.gender,
    sponsorProfile:
      u.role === "sponsor"
        ? {
            phoneContact: u.sponsorProfile?.phoneContact ?? "",
            company: u.sponsorProfile?.company ?? "",
            corporateLogo: u.sponsorProfile?.corporateLogo ?? "",
            projectBrief: u.sponsorProfile?.projectBrief ?? "",
            takenExitSurvey: Boolean(u.sponsorProfile?.takenExitSurvey),
          }
        : undefined,
  }
}

function buildPayload(role: UserRole, draft: UpdateMeInput): UpdateMeInput {
  // Build the PATCH body. Empty strings are treated as "leave unchanged"
  // rather than "clear"; a dedicated UI for clearing values can be added later.
  const payload: UpdateMeInput = {}
  if ((draft.name ?? "").trim()) payload.name = draft.name!.trim()
  if ((draft.preferredName ?? "").trim())
    payload.preferredName = draft.preferredName!.trim()
  if (draft.gender) payload.gender = draft.gender

  if (role === "sponsor" && draft.sponsorProfile) {
    const sp: NonNullable<UpdateMeInput["sponsorProfile"]> = {}
    const src = draft.sponsorProfile
    if (typeof src.phoneContact === "string" && src.phoneContact.trim())
      sp.phoneContact = src.phoneContact.trim()
    if (typeof src.company === "string" && src.company.trim())
      sp.company = src.company.trim()
    if (typeof src.corporateLogo === "string" && src.corporateLogo.trim())
      sp.corporateLogo = src.corporateLogo.trim()
    if (typeof src.projectBrief === "string" && src.projectBrief.trim())
      sp.projectBrief = src.projectBrief.trim()
    if (typeof src.takenExitSurvey === "boolean")
      sp.takenExitSurvey = src.takenExitSurvey
    if (Object.keys(sp).length > 0) payload.sponsorProfile = sp
  }

  return payload
}
