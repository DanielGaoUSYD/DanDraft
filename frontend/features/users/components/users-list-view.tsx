"use client"

// Reusable admin "users" list view: search + role filter + pagination
// + New-user entry point.
// Both the role-specific routes (/admin/users/{students,sponsors,instructors,admins})
// and the combined /admin/users page render this component; they differ only
// in roleFilter / showRoleSelect / title / defaults.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Loader2, Plus, Search, Upload, UserCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError } from "@/lib/api/client"
import type { UserRole } from "@/lib/api/auth"
import { adminListUsers, displayNameOf, type Me } from "@/lib/api/users"
import { Pagination, DEFAULT_PAGE_SIZE } from "@/shared/components/pagination"
import { NewUserDialog } from "./new-user-dialog"

const ROLE_FILTERS: { value: "" | UserRole; label: string }[] = [
  { value: "", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "instructor", label: "Instructor" },
  { value: "sponsor", label: "Sponsor" },
  { value: "student", label: "Student" },
]

export type UsersListViewProps = {
  title: string
  subtitle?: string
  // Fixed role filter: role-specific pages supply this; the overview leaves it undefined.
  roleFilter?: UserRole
  // Whether to render the top "All roles / Admin / ..." dropdown. Shown on the
  // overview, hidden on role-specific pages.
  showRoleSelect?: boolean
  // Default role pre-selected in the New-user dialog.
  newUserDefaultRole?: UserRole
  // Locks the role selector in the New-user dialog (role-specific pages only).
  lockNewUserRole?: boolean
  // Row link template; the "{id}" placeholder is replaced with the user's id.
  editHrefTemplate?: string
}

export function UsersListView({
  title,
  subtitle,
  roleFilter,
  showRoleSelect = false,
  newUserDefaultRole = "student",
  lockNewUserRole = false,
  editHrefTemplate = "/admin/users/{id}",
}: UsersListViewProps) {
  const [items, setItems] = useState<Me[]>([])
  const [total, setTotal] = useState(0)
  // Newer backends return totalPages directly; fall back to computing from
  // `total` when a legacy backend omits it.
  const [serverTotalPages, setServerTotalPages] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const [extraRole, setExtraRole] = useState<"" | UserRole>("")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  // Bumped by mutations (e.g. after creating a user) to force a re-fetch
  // without a dedicated `reload` callback. Kept here instead of calling a
  // memoized `load()` from an effect so we stay clear of
  // `react-hooks/set-state-in-effect`.
  const [reloadNonce, setReloadNonce] = useState(0)
  // Effective role filter: the `roleFilter` prop wins over the dropdown
  // (role-specific pages always hit this branch).
  const effectiveRole = roleFilter ?? (extraRole || undefined)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  // Data fetch effect. Inlined (rather than wrapped in useCallback) so the
  // setState calls live inside an async callback — not synchronously in the
  // effect body — which is what the react-hooks rule is actually asking for.
  // A `cancelled` flag prevents late responses from overwriting newer state
  // if the deps change mid-flight.
  useEffect(() => {
    let cancelled = false
    // Wrapped in an async IIFE so every setState lives inside async code,
    // not synchronously in the effect body. The `cancelled` flag drops
    // responses that arrive after the deps changed.
    void (async () => {
      setLoading(true)
      try {
        const resp = await adminListUsers({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          role: effectiveRole,
          search: debouncedSearch || undefined,
        })
        if (cancelled) return
        setItems(resp.items)
        setTotal(resp.total)
        setServerTotalPages(
          typeof resp.totalPages === "number" ? resp.totalPages : null,
        )
        setError(null)
      } catch (err) {
        if (cancelled) return
        setError(
          err instanceof ApiError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Failed to load users.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [page, effectiveRole, debouncedSearch, reloadNonce])

  // Prefer the backend's totalPages; fall back to a local computation when
  // omitted. Floor at 1 so the pagination bar never renders "Page 1 / 0".
  const totalPages = useMemo(
    () =>
      serverTotalPages !== null
        ? Math.max(1, serverTotalPages)
        : Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE)),
    [serverTotalPages, total],
  )

  return (
    <main className="flex-1 p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="mb-1 flex items-center gap-2 text-2xl font-semibold">
            <UserCircle className="h-6 w-6 text-muted-foreground" />
            {title}
          </h1>
          {subtitle ? (
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {/* Bulk upload lives on its own page (file picker, dry-run preview,
              per-row report). Shortcut from every users list so admins can
              get there without walking through the sidebar. */}
          <Link href="/admin/users/bulk-upload">
            <Button size="sm" variant="outline">
              <Upload className="mr-2 h-4 w-4" /> Bulk upload
            </Button>
          </Link>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="mr-2 h-4 w-4" /> New user
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, preferred name, or company..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              // Reset pagination alongside the filter change so the next
              // fetch doesn't land on an empty trailing page. Done inline in
              // the handler (rather than in a reactive effect) to avoid a
              // setState-in-effect chain.
              setPage(1)
            }}
          />
        </div>
        {showRoleSelect ? (
          <select
            value={extraRole}
            onChange={(e) => {
              setExtraRole(e.target.value as "" | UserRole)
              setPage(1)
            }}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {ROLE_FILTERS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        ) : null}
        <div className="ml-auto text-sm text-muted-foreground">
          {loading ? (
            <span className="inline-flex items-center gap-1">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> loading…
            </span>
          ) : (
            `${total} user${total === 1 ? "" : "s"}`
          )}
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

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              {!roleFilter ? <TableHead>Role</TableHead> : null}
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && !loading ? (
              <TableRow>
                <TableCell
                  colSpan={roleFilter ? 4 : 5}
                  className="py-8 text-center text-sm text-muted-foreground"
                >
                  No users match these filters.
                </TableCell>
              </TableRow>
            ) : (
              items.map((u) => {
                const href = editHrefTemplate.replace("{id}", u._id)
                return (
                  <TableRow key={u._id} className="cursor-pointer">
                    <TableCell>
                      <Link href={href} className="block font-medium hover:underline">
                        {displayNameOf(u)}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <Link href={href} className="block">
                        {u.email}
                      </Link>
                    </TableCell>
                    {!roleFilter ? (
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="secondary">{u.role}</Badge>
                          {(u.roles ?? [])
                            .filter((r) => r !== u.role)
                            .map((r) => (
                              <Badge key={r} variant="outline">
                                {r}
                              </Badge>
                            ))}
                        </div>
                      </TableCell>
                    ) : null}
                    <TableCell>
                      {u.status ? (
                        <Badge variant={u.status === "active" ? "default" : "outline"}>
                          {u.status}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.updatedAt ? new Date(u.updatedAt).toLocaleString() : "—"}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={setPage}
        disabled={loading}
      />

      {showCreate ? (
        <NewUserDialog
          defaultRole={newUserDefaultRole}
          lockRole={lockNewUserRole}
          onClose={() => setShowCreate(false)}
          onCreated={(res) => {
            setFlash(
              `Created ${res.user.email}. Temporary password (shown once): ${res.temporaryPassword}`,
            )
            setShowCreate(false)
            // Bump the nonce to trigger the fetch effect rather than calling
            // a memoized `load()` (which would re-introduce setState-in-effect).
            setReloadNonce((n) => n + 1)
          }}
        />
      ) : null}
    </main>
  )
}
