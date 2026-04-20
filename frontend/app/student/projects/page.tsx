"use client"

// Student-facing project browser: server-side pagination + search, sorted
// by popularity (descending) on the backend. Shows projects in
// submitted / under_review / approved via a single multi-status request
// (`lifecycleStatuses`), replacing the old 3x parallel page-size-100 fetch.

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Search, Loader2, Star, RefreshCw, ExternalLink } from "lucide-react"
import {
  castVote,
  listProjects,
  type ProjectSummary,
} from "@/lib/api/projects"
import { ApiError } from "@/lib/api/client"
import { Pagination, DEFAULT_PAGE_SIZE } from "@/components/common/pagination"

// Lifecycle states students may vote on (mirrors backend VOTABLE_LIFECYCLE_STATUSES).
const VOTABLE_STATUSES = "submitted,under_review,approved"

const RANKS: Array<{ rank: 1 | 2 | 3; label: string }> = [
  { rank: 1, label: "1st" },
  { rank: 2, label: "2nd" },
  { rank: 3, label: "3rd" },
]

export default function StudentProjectsPage() {
  const [items, setItems] = useState<ProjectSummary[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  // Bumped by the Refresh button to force a re-fetch without recreating a
  // memoized callback. Using a nonce here keeps setState calls out of an
  // effect that depends on a useCallback (which would trip
  // react-hooks/set-state-in-effect).
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  // Data fetch effect. Async IIFE so every setState lives in async code;
  // the `cancelled` guard drops responses that return after the deps change.
  // Page reset on search change is handled in the input's onChange below.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const resp = await listProjects({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          lifecycleStatuses: VOTABLE_STATUSES,
          search: debouncedSearch || undefined,
          sort: "-popularity",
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
              : "Failed to load projects",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [page, debouncedSearch, reloadNonce])

  async function handleVote(id: string, rank: 1 | 2 | 3) {
    setBusyId(id)
    setFlash(null)
    try {
      const updated = await castVote(id, rank)
      // Patch the updated project into place instead of reloading the list,
      // so the user's scroll position and filters survive.
      setItems((prev) =>
        prev.map((p) => (p._id === id ? { ...p, ...updated } : p)),
      )
      setFlash(`Voted ${rank} preference for "${updated.name}".`)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Vote failed",
      )
    } finally {
      setBusyId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE))

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-border bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="text-muted-foreground">
              Browse available projects and cast your preferences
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
      </header>

      <main className="flex-1 overflow-auto p-6">
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                // Reset pagination inline with the filter change rather than
                // in a reactive effect, to satisfy the hooks lint rule.
                setPage(1)
              }}
            />
          </div>
          <span className="self-center text-sm text-muted-foreground">
            {loading ? "Loading..." : `${total} project(s)`}
          </span>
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
            Loading projects...
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Card key={p._id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">
                    #{p.projectNo} &middot; {p.name}
                  </CardTitle>
                  <Badge variant="secondary" className="shrink-0">
                    {p.degreeType}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2">
                  {p.background}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3">
                <div className="text-sm">
                  <span className="font-semibold text-muted-foreground">
                    Objectives:{" "}
                  </span>
                  <span className="line-clamp-2">{p.objectives}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Star className="h-3 w-3" /> Popularity: {p.popularity} (1st{" "}
                  {p.votes.first} / 2nd {p.votes.second} / 3rd {p.votes.third})
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  {RANKS.map(({ rank, label }) => (
                    <Button
                      key={rank}
                      size="sm"
                      variant="outline"
                      onClick={() => void handleVote(p._id, rank)}
                      disabled={busyId === p._id}
                    >
                      {busyId === p._id ? (
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      ) : null}
                      Vote {label}
                    </Button>
                  ))}
                  <Link href={`/student/projects/${p._id}`} className="ml-auto">
                    <Button size="sm" variant="ghost">
                      <ExternalLink className="mr-1 h-3 w-3" />
                      Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {!loading && items.length === 0 && !error ? (
          <p className="py-12 text-center text-muted-foreground">
            No votable projects right now.
          </p>
        ) : null}

        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          disabled={loading}
        />
      </main>
    </div>
  )
}
