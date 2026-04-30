"use client"

// Admin one-stop view of every project.
// Features:
//   - Filter by lifecycleStatus / degreeType / releaseState / free-text search.
//   - Server-side pagination (backend returns page / pageSize / total).
//   - One-click CSV export via GET /api/projects/export, carrying the current filters.
//   - Row click opens the detail at /admin/projects/[id].

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  RotateCcw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DEGREE_TYPES,
  LIFECYCLE_STATUSES,
  RELEASE_STATES,
  deleteProject,
  downloadProjectsCsv,
  listProjects,
  restoreProject,
  type DegreeType,
  type LifecycleStatus,
  type ListParams,
  type ProjectSummary,
  type ReleaseState,
} from "@/lib/api/projects"
import { ApiError } from "@/lib/api/client"
import { Pagination, DEFAULT_PAGE_SIZE } from "@/shared/components/pagination"

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-100 text-slate-800",
  pending_guest_review: "bg-amber-100 text-amber-800",
  pending_sponsor_confirmation: "bg-amber-100 text-amber-800",
  submitted: "bg-blue-100 text-blue-800",
  under_review: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  released: "bg-emerald-100 text-emerald-800",
  closed: "bg-zinc-200 text-zinc-800",
}

export default function AdminAllProjectsPage() {
  const [items, setItems] = useState<ProjectSummary[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  // Tracks which row has an in-flight soft-delete / restore request.
  const [busyId, setBusyId] = useState<string | null>(null)
  // Bumped after mutations (delete / restore) or the Refresh button to force
  // the fetch effect to re-run without going through a memoized callback.
  const [reloadNonce, setReloadNonce] = useState(0)

  // Filter state. `search` is debounced locally before it flows into the query.
  const [lifecycle, setLifecycle] = useState<LifecycleStatus | "">("")
  const [degree, setDegree] = useState<DegreeType | "">("")
  const [release, setRelease] = useState<ReleaseState | "">("")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [includeDeleted, setIncludeDeleted] = useState(false)
  const [includeClosed, setIncludeClosed] = useState(false)
  const [needsAction, setNeedsAction] = useState(false)

  useEffect(() => {
    // Simple debounce: wait 300ms after typing stops before re-querying so
    // every keystroke doesn't hit the backend.
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const queryParams = useMemo<ListParams>(() => {
    const q: ListParams = { page, pageSize: DEFAULT_PAGE_SIZE }
    if (lifecycle) q.lifecycleStatus = lifecycle
    if (degree) q.degreeType = degree
    if (release) q.releaseState = release
    if (debouncedSearch) q.search = debouncedSearch
    if (includeDeleted) q.includeDeleted = true
    if (includeClosed) q.includeClosed = true
    if (needsAction) q.needsAction = true
    return q
  }, [
    page,
    lifecycle,
    degree,
    release,
    debouncedSearch,
    includeDeleted,
    includeClosed,
    needsAction,
  ])

  // Data fetch. The async work is wrapped in an IIFE so every setState call
  // lives inside an async callback rather than synchronously in the effect
  // body (satisfies `react-hooks/set-state-in-effect`). A `cancelled` flag
  // discards stale responses when the deps change mid-flight.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        const resp = await listProjects(queryParams)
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
  }, [queryParams, reloadNonce])

  // Any filter change resets to page 1 so we never land on an empty trailing
  // page. Handled inline in the onChange callbacks below.
  function resetToPageOne() {
    setPage(1)
  }

  async function handleDelete(p: ProjectSummary) {
    if (
      !window.confirm(
        `Soft-delete project #${p.projectNo} "${p.name}"? It will disappear from normal lists but can be restored.`,
      )
    ) {
      return
    }
    setBusyId(p._id)
    setFlash(null)
    try {
      await deleteProject(p._id)
      setFlash(`Soft-deleted #${p.projectNo}.`)
      setReloadNonce((n) => n + 1)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Delete failed",
      )
    } finally {
      setBusyId(null)
    }
  }

  async function handleRestore(p: ProjectSummary) {
    setBusyId(p._id)
    setFlash(null)
    try {
      await restoreProject(p._id)
      setFlash(`Restored #${p.projectNo}.`)
      setReloadNonce((n) => n + 1)
    } catch (err) {
      setFlash(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Restore failed",
      )
    } finally {
      setBusyId(null)
    }
  }

  async function handleExport() {
    setExporting(true)
    setFlash(null)
    try {
      // Export uses the same filters as the list but drops pagination
      // (backend streams the full result set).
      const { page: _p, pageSize: _s, includeDeleted: _d, ...exportParams } =
        queryParams
      void _p
      void _s
      void _d
      await downloadProjectsCsv(exportParams)
      setFlash("CSV export downloaded.")
    } catch (err) {
      setFlash(
        err instanceof Error ? err.message : "CSV export failed",
      )
    } finally {
      setExporting(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE))

  return (
    <main className="flex-1 p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">All Projects</h1>
          <p className="text-sm text-muted-foreground">
            Full list of proposals across every lifecycle stage.
          </p>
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
          <Button size="sm" onClick={() => void handleExport()} disabled={exporting}>
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Export CSV
          </Button>
        </div>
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

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-end gap-3">
            <CardTitle className="text-lg">Projects</CardTitle>
            <span className="text-sm text-muted-foreground">
              {loading ? "Loading..." : `${total} result(s)`}
            </span>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name / background / objectives..."
                className="pl-9"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  resetToPageOne()
                }}
              />
            </div>
            <FilterSelect
              value={lifecycle}
              onChange={(v) => {
                setLifecycle(v as LifecycleStatus | "")
                resetToPageOne()
              }}
              options={[
                { value: "", label: "All lifecycle states" },
                ...LIFECYCLE_STATUSES.map((x) => ({ value: x, label: x })),
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <FilterSelect
                value={degree}
                onChange={(v) => {
                  setDegree(v as DegreeType | "")
                  resetToPageOne()
                }}
                options={[
                  { value: "", label: "All degrees" },
                  ...DEGREE_TYPES.map((x) => ({ value: x, label: x })),
                ]}
              />
              <FilterSelect
                value={release}
                onChange={(v) => {
                  setRelease(v as ReleaseState | "")
                  resetToPageOne()
                }}
                options={[
                  { value: "", label: "All release" },
                  ...RELEASE_STATES.map((x) => ({ value: x, label: x })),
                ]}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2 text-sm text-muted-foreground">
            <label className="inline-flex select-none items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                checked={includeDeleted}
                onChange={(e) => {
                  setIncludeDeleted(e.target.checked)
                  resetToPageOne()
                }}
              />
              Include soft-deleted projects
            </label>
            <label className="inline-flex select-none items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                checked={includeClosed}
                onChange={(e) => {
                  setIncludeClosed(e.target.checked)
                  resetToPageOne()
                }}
              />
              Include closed projects
            </label>
            <label className="inline-flex select-none items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                checked={needsAction}
                onChange={(e) => {
                  setNeedsAction(e.target.checked)
                  resetToPageOne()
                }}
              />
              Needs action (ops inbox)
            </label>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Lifecycle</TableHead>
                <TableHead>Degree</TableHead>
                <TableHead>Release</TableHead>
                <TableHead>Popularity</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="w-[1%] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 && !loading ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No projects match these filters.
                  </TableCell>
                </TableRow>
              ) : null}
              {items.map((p) => {
                const isDeleted = Boolean(p.deletedAt)
                return (
                  <TableRow
                    key={p._id}
                    className={
                      isDeleted
                        ? "bg-red-50/50 text-muted-foreground hover:bg-red-50"
                        : "hover:bg-accent"
                    }
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        #{p.projectNo}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link
                        href={`/admin/projects/${p._id}`}
                        className="flex items-center gap-2"
                      >
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className={isDeleted ? "line-through" : ""}>
                          {p.name}
                        </span>
                        {isDeleted ? (
                          <Badge variant="outline" className="ml-1 text-xs">
                            deleted
                          </Badge>
                        ) : null}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        <Badge
                          className={
                            STATUS_STYLES[p.lifecycleStatus] ??
                            "bg-slate-100 text-slate-800"
                          }
                        >
                          {p.lifecycleStatus}
                        </Badge>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        {p.degreeType}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        {p.releaseState}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        {p.popularity}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <Link href={`/admin/projects/${p._id}`} className="block">
                        {new Date(p.updatedAt).toLocaleDateString()}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right">
                      {isDeleted ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === p._id}
                          onClick={() => void handleRestore(p)}
                        >
                          {busyId === p._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <RotateCcw className="h-4 w-4" />
                          )}
                          <span className="ml-1">Restore</span>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          disabled={busyId === p._id}
                          onClick={() => void handleDelete(p)}
                        >
                          {busyId === p._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          <span className="ml-1">Delete</span>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            disabled={loading}
            summary={loading ? undefined : `${total} result(s)`}
          />
        </CardContent>
      </Card>
    </main>
  )
}

function FilterSelect({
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
      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
