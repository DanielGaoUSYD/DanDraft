"use client"

// Sponsor project list:
//   - "My proposals": fetched with `sponsorId=me` to surface the caller's
//     own projects (editable).
//   - "Other proposals": plain list request; the backend role mask keeps
//     these visible but read-only.
// Each section has its own pagination; the search box is shared and feeds
// both queries.

import { useEffect, useState } from "react"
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
import { Search, FileText, Plus } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { listProjects, type ProjectSummary } from "@/lib/api/projects"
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

export default function ProjectProposalPage() {
  const [searchInput, setSearchInput] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")

  // Debounce search by 300ms so each keystroke doesn't fire two backend requests.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  return (
    <main className="flex-1 p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Project Proposal
          </h1>
          <p className="text-muted-foreground">
            Manage your own proposals and browse what other sponsors are running.
          </p>
        </div>
        <Link href="/sponsor/project-proposal/new">
          <Button size="sm">
            <Plus className="mr-2 h-4 w-4" /> New proposal
          </Button>
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search across both lists..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* `key` includes the search term so the section remounts (and resets
          its internal page state to 1) whenever the user changes the filter.
          This avoids the react-hooks setState-in-effect warning that a
          reactive `setPage(1)` effect would otherwise trigger. */}
      <ProposalSection
        key={`mine|${debouncedSearch}`}
        title="My proposals"
        subtitle="Proposals linked to your sponsor account."
        search={debouncedSearch}
        sponsorMine
        emptyLabel={
          "No proposals yet. Click \u201CNew proposal\u201D to create one, or ask an admin to approve a guest submission under your email."
        }
      />

      <ProposalSection
        key={`others|${debouncedSearch}`}
        title="Other proposals"
        subtitle="Read-only view of proposals owned by other sponsors."
        search={debouncedSearch}
        sponsorMine={false}
        emptyLabel="No other proposals to browse yet."
      />
    </main>
  )
}

// ===== Reusable server-paginated section =====

function ProposalSection({
  title,
  subtitle,
  search,
  sponsorMine,
  emptyLabel,
}: {
  title: string
  subtitle: string
  search: string
  sponsorMine: boolean
  emptyLabel: string
}) {
  const [items, setItems] = useState<ProjectSummary[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Data fetch. Wrapped in an async IIFE so all setState happens inside
  // async code, not synchronously in the effect body. `cancelled` drops
  // late responses after the deps change. Pagination reset on search change
  // is handled by remounting the whole section via `key` in the parent.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      setLoading(true)
      try {
        // My proposals  → sponsorId=me
        // Other proposals: excludeSponsorId=me so the backend omits the
        // caller's own rows, keeping pagination totals accurate.
        const resp = await listProjects({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          search: search || undefined,
          ...(sponsorMine ? { sponsorId: "me" } : { excludeSponsorId: "me" }),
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
  }, [page, search, sponsorMine])

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE))

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <span className="text-sm text-muted-foreground">
            {loading ? "Loading..." : `${total} proposal(s)`}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </div>
        ) : null}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Popularity</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && !loading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-6 text-center text-sm text-muted-foreground"
                >
                  {emptyLabel}
                </TableCell>
              </TableRow>
            ) : null}
            {items.map((p) => (
              <TableRow key={p._id} className="cursor-pointer hover:bg-accent">
                <TableCell className="font-mono text-xs text-muted-foreground">
                  <Link
                    href={`/sponsor/project-proposal/${p._id}`}
                    className="block"
                  >
                    #{p.projectNo}
                  </Link>
                </TableCell>
                <TableCell className="font-medium">
                  <Link
                    href={`/sponsor/project-proposal/${p._id}`}
                    className="flex items-center gap-2"
                  >
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    {p.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Link
                    href={`/sponsor/project-proposal/${p._id}`}
                    className="block"
                  >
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
                  <Link
                    href={`/sponsor/project-proposal/${p._id}`}
                    className="block"
                  >
                    {p.popularity}
                  </Link>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  <Link
                    href={`/sponsor/project-proposal/${p._id}`}
                    className="block"
                  >
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          disabled={loading}
        />
      </CardContent>
    </Card>
  )
}
