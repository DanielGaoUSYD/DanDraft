"use client"

// Data Explorer
//
// Read-only admin view over the backend whitelist of browsable
// collections (/admin/explorer/tables). Lets an admin:
//   - pick a table from a dropdown
//   - scroll through paginated rows
//   - inspect individual documents by expanding a row (full JSON payload)
//
// Mutations are deliberately not supported here — for that, go through
// the relevant management pages (Users, Projects, ...), which apply
// validation and audit logging.

import { useEffect, useMemo, useState } from "react"
import { AlertCircle, ChevronDown, ChevronRight, Loader2 } from "lucide-react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Pagination } from "@/components/common/pagination"
import { ApiError } from "@/lib/api/client"
import {
  getExplorerTable,
  listExplorerTables,
  type ExplorerPageResult,
  type ExplorerTableMeta,
} from "@/lib/api/admin-explorer"

// Page size kept separate from the standard 20/page elsewhere: rows here
// are generic JSON blobs rendered as summarised cells and are a bit
// denser than the regular list pages.
const PAGE_SIZE = 50

export default function AdminDataExplorerPage() {
  const [tables, setTables] = useState<ExplorerTableMeta[] | null>(null)
  const [tablesError, setTablesError] = useState<string | null>(null)

  // Currently selected table slug. `null` until the first table list
  // resolves; after that it auto-selects the first table.
  const [selected, setSelected] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  // Bumping this triggers a re-fetch of the current table page without
  // changing the selection — used for the "Refresh" button.
  const [reloadNonce, setReloadNonce] = useState(0)

  const [data, setData] = useState<ExplorerPageResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Rows the user has expanded to see the raw document. Tracked as a set
  // of row indices local to the currently displayed page.
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  // Load the list of browsable tables once on mount. Async IIFE keeps
  // setState out of the effect's synchronous path.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await listExplorerTables()
        if (cancelled) return
        setTables(list)
        if (list.length > 0) setSelected(list[0].name)
      } catch (err) {
        if (cancelled) return
        setTablesError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load tables.",
        )
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Re-fetch rows whenever the selected table / page changes, or when the
  // user manually triggers a refresh.
  useEffect(() => {
    if (!selected) return
    let cancelled = false
    void (async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await getExplorerTable(selected, page, PAGE_SIZE)
        if (cancelled) return
        setData(res)
        setExpanded(new Set())
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load rows.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [selected, page, reloadNonce])

  const summary = useMemo(() => {
    if (!data) return undefined
    return `${data.total.toLocaleString()} row${data.total === 1 ? "" : "s"}`
  }, [data])

  return (
    <main className="flex-1 p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Data Explorer</h1>
          <p className="text-sm text-muted-foreground">
            Read-only view of the core collections. Mutations go through
            the domain-specific admin pages.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Table</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-[320px_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="explorer-table">Collection</Label>
              <select
                id="explorer-table"
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                value={selected ?? ""}
                onChange={(e) => {
                  setSelected(e.target.value || null)
                  // Switching table resets to the first page.
                  setPage(1)
                }}
                disabled={!tables || tablesError !== null}
              >
                {!tables ? <option value="">Loading…</option> : null}
                {tables?.length === 0 ? (
                  <option value="">No tables available</option>
                ) : null}
                {tables?.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.label} ({t.count.toLocaleString()})
                  </option>
                ))}
              </select>
              {tablesError ? (
                <p className="flex items-center gap-1 text-xs text-red-700">
                  <AlertCircle className="h-3.5 w-3.5" /> {tablesError}
                </p>
              ) : null}
            </div>
            <div className="flex items-end justify-end">
              <button
                type="button"
                className="text-sm text-muted-foreground underline-offset-2 hover:underline"
                onClick={() => setReloadNonce((n) => n + 1)}
                disabled={!selected || loading}
              >
                Refresh
              </button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {data ? data.label : "Rows"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </div>
            ) : null}

            {loading && !data ? (
              <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading rows…
              </div>
            ) : null}

            {data && data.items.length === 0 ? (
              <p className="rounded-md border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                Collection is empty.
              </p>
            ) : null}

            {data && data.items.length > 0 ? (
              <div className="overflow-x-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[32px]" />
                      {data.columns.map((c) => (
                        <TableHead key={c} className="whitespace-nowrap">
                          {c}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.items.map((row, idx) => {
                      const isOpen = expanded.has(idx)
                      return (
                        <ExplorerRow
                          key={String(row._id ?? idx)}
                          row={row}
                          columns={data.columns}
                          expanded={isOpen}
                          onToggle={() =>
                            setExpanded((prev) => {
                              const next = new Set(prev)
                              if (next.has(idx)) next.delete(idx)
                              else next.add(idx)
                              return next
                            })
                          }
                        />
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : null}

            {data && data.totalPages > 1 ? (
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                onChange={(p) => setPage(p)}
                disabled={loading}
                summary={summary}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

// A single row rendered as a compact line. Clicking the chevron toggles
// a second row underneath that shows the full document as pretty-printed
// JSON — deliberately simple so admins can eyeball unfamiliar data
// without writing a Mongo query.
function ExplorerRow({
  row,
  columns,
  expanded,
  onToggle,
}: {
  row: Record<string, unknown>
  columns: string[]
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <>
      <TableRow>
        <TableCell className="w-[32px] align-top">
          <button
            type="button"
            onClick={onToggle}
            aria-label={expanded ? "Collapse row" : "Expand row"}
            className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted"
          >
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        </TableCell>
        {columns.map((c) => (
          <TableCell
            key={c}
            className="max-w-[220px] truncate whitespace-nowrap font-mono text-xs"
            title={formatCell(row[c])}
          >
            {formatCell(row[c])}
          </TableCell>
        ))}
      </TableRow>
      {expanded ? (
        <TableRow>
          <TableCell colSpan={columns.length + 1} className="bg-muted/30 p-0">
            <pre className="max-h-[360px] overflow-auto p-3 text-xs leading-relaxed">
              {JSON.stringify(row, null, 2)}
            </pre>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  )
}

// Compact display of a single cell value. Objects / arrays collapse to
// their JSON form (also truncated by the surrounding <td>).
function formatCell(v: unknown): string {
  if (v === null || v === undefined) return "—"
  if (typeof v === "string") return v
  if (typeof v === "number" || typeof v === "boolean") return String(v)
  try {
    return JSON.stringify(v)
  } catch {
    return String(v)
  }
}
