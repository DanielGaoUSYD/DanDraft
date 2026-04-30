"use client"

// Admin review queue: shows projects in `pending_guest_review` and
// `pending_sponsor_confirmation` states. Server-side paginated (DEFAULT_PAGE_SIZE),
// newest first.

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import {
  Loader2,
  Mail,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
} from "lucide-react"
import {
  approveGuestSubmission,
  confirmSponsor,
  listProjects,
  type ProjectSummary,
} from "@/lib/api/projects"
import { ApiError } from "@/lib/api/client"
import { Pagination, DEFAULT_PAGE_SIZE } from "@/shared/components/pagination"
import { TempPasswordDialog } from "@/features/users/components/temp-password-dialog"

const REVIEW_STATUSES = "pending_guest_review,pending_sponsor_confirmation"

export default function AdminProjectProposalPage() {
  const [items, setItems] = useState<ProjectSummary[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Tracks which row has an in-flight mutation to block duplicate clicks.
  const [busyId, setBusyId] = useState<string | null>(null)
  // Short-lived status banner (avoids pulling in a global toast provider).
  const [flash, setFlash] = useState<string | null>(null)
  // When approving a guest submission auto-provisions a sponsor account,
  // show the one-time temporary password to the admin via a dialog.
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    email: string
    temporaryPassword: string
  } | null>(null)
  // Bumped by the Refresh button to force a re-fetch without calling a
  // memoized `reload()` (which would introduce a setState-in-effect chain).
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    let cancelled = false
    // Async IIFE keeps every setState inside async code, not synchronously in
    // the effect body. `cancelled` drops late responses.
    void (async () => {
      setLoading(true)
      try {
        const resp = await listProjects({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          lifecycleStatuses: REVIEW_STATUSES,
          sort: "-createdAt",
        })
        if (cancelled) return
        setItems(resp.items)
        setTotal(resp.total)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load proposals",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [page, reloadNonce])

  async function handleApprove(id: string) {
    setBusyId(id)
    setFlash(null)
    try {
      const { project: updated, sponsorProvisioning } =
        await approveGuestSubmission(id)
      setItems((prev) => prev.map((p) => (p._id === id ? updated : p)))

      // Three outcomes drive different UI feedback:
      //  - New sponsor account created (created=true) -> show the one-time password dialog.
      //  - Existing sponsor reused (created=false) -> flash note, no password to hand out.
      //  - No guestContact.email or provisioning failed (sponsorProvisioning=null) -> flash only.
      if (sponsorProvisioning?.created && sponsorProvisioning.temporaryPassword) {
        setTempPasswordInfo({
          email: sponsorProvisioning.email,
          temporaryPassword: sponsorProvisioning.temporaryPassword,
        })
        setFlash(
          `Approved #${updated.projectNo}. New sponsor account created for ${sponsorProvisioning.email}; copy the temporary password before closing the dialog.`,
        )
      } else if (sponsorProvisioning && !sponsorProvisioning.created) {
        setFlash(
          `Approved #${updated.projectNo}. Reused existing sponsor account (${sponsorProvisioning.email}); no temporary password issued.`,
        )
      } else {
        setFlash(
          `Approved #${updated.projectNo}. No sponsor account was provisioned automatically (check server logs for details).`,
        )
      }
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Approve failed",
      )
    } finally {
      setBusyId(null)
    }
  }

  async function handleConfirm(id: string) {
    setBusyId(id)
    setFlash(null)
    try {
      const updated = await confirmSponsor(id)
      // After confirmation the project moves to `submitted`, drop it from this queue.
      setItems((prev) => prev.filter((p) => p._id !== id))
      setTotal((t) => Math.max(0, t - 1))
      setFlash(`Confirmed #${updated.projectNo}; moved to submitted.`)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Confirm failed",
      )
    } finally {
      setBusyId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE))

  return (
    <div className="flex h-full flex-col">
      <main className="flex-1 p-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Project Proposals</h1>
            <p className="text-muted-foreground">
              Review guest submissions, approve them and finalise sponsor
              bindings
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            disabled={loading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {flash ? (
          <div className="mb-4 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            {flash}
          </div>
        ) : null}

        {error ? (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {loading && items.length === 0 ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading proposals...
          </div>
        ) : null}

        <div className="mb-2 text-sm text-muted-foreground">
          {loading ? "Loading..." : `${total} item(s) awaiting review`}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {items.map((p) => {
            const isGuest = p.lifecycleStatus === "pending_guest_review"
            const isConfirm =
              p.lifecycleStatus === "pending_sponsor_confirmation"
            return (
              <Card key={p._id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      #{p.projectNo} &middot; {p.name}
                    </CardTitle>
                    <Badge
                      className={
                        isGuest
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-800"
                      }
                    >
                      {p.lifecycleStatus}
                    </Badge>
                  </div>
                  <CardDescription>
                    {p.guestContact?.email ? (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {p.guestContact.email}
                      </span>
                    ) : p.sponsor ? (
                      <span className="font-mono text-xs">
                        sponsor:{" "}
                        {typeof p.sponsor === "string"
                          ? p.sponsor.slice(-6)
                          : (p.sponsor.email ?? p.sponsor._id.slice(-6))}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">no contact</span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid gap-2 text-sm">
                    <div>
                      <span className="font-semibold text-muted-foreground">
                        Background:{" "}
                      </span>
                      <span className="line-clamp-2">{p.background}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-muted-foreground">
                        Objectives:{" "}
                      </span>
                      <span className="line-clamp-2">{p.objectives}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {isGuest ? (
                      <Button
                        size="sm"
                        onClick={() => void handleApprove(p._id)}
                        disabled={busyId === p._id}
                      >
                        {busyId === p._id ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                        )}
                        Approve & email sponsor
                      </Button>
                    ) : null}
                    {isConfirm ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void handleConfirm(p._id)}
                        disabled={busyId === p._id}
                      >
                        {busyId === p._id ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-2 h-4 w-4" />
                        )}
                        Confirm & submit
                      </Button>
                    ) : null}
                    <Link href={`/admin/projects/${p._id}`}>
                      <Button size="sm" variant="ghost">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        View details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {!loading && items.length === 0 && !error ? (
          <p className="py-12 text-center text-muted-foreground">
            No proposals waiting for review.
          </p>
        ) : null}

        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          disabled={loading}
        />

        {tempPasswordInfo ? (
          <TempPasswordDialog
            open
            title="Sponsor account provisioned"
            description="A new sponsor account was created for this guest submission. Copy the temporary password now — it will not be shown again."
            email={tempPasswordInfo.email}
            temporaryPassword={tempPasswordInfo.temporaryPassword}
            onClose={() => setTempPasswordInfo(null)}
          />
        ) : null}
      </main>
    </div>
  )
}
