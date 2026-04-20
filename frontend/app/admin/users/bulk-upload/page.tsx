"use client"

// Bulk user upload
//
// Admin page for POST /users/bulk-upload. Workflow:
//   1. Admin downloads the CSV template (correct column order + an
//      example row per role).
//   2. Admin selects / drags a CSV file.
//   3. Optional "Dry run" checkbox runs validation end-to-end without
//      persisting anything, so the preview is confident and the admin
//      can fix a typo before committing.
//   4. Preview shows per-row report (created / skipped / errors). If
//      any rows produced a temporary password, a "Download credentials"
//      button dumps them to a second CSV.
//
// The backend enforces the 5 MB limit; this page only mirrors it in the
// UI so users don't waste a round-trip for obviously-too-big files.

import { useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  UploadCloud,
  XCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { ApiError } from "@/lib/api/client"
import {
  BULK_UPLOAD_CSV_TEMPLATE,
  bulkUploadUsers,
  type BulkUploadResult,
} from "@/lib/api/bulk-upload"

const MAX_FILE_BYTES = 5 * 1024 * 1024

export default function AdminUsersBulkUploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [dryRun, setDryRun] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BulkUploadResult | null>(null)
  // Track the most recent non-dry-run result so we can export credentials
  // even after the admin runs a follow-up dry run to validate a patch.
  const [lastRealResult, setLastRealResult] =
    useState<BulkUploadResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  async function handleSubmit() {
    setError(null)
    if (!file) {
      setError("Please choose a CSV file first.")
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 5 MB limit.")
      return
    }
    setUploading(true)
    try {
      const res = await bulkUploadUsers(file, { dryRun })
      setResult(res)
      if (!res.dryRun) setLastRealResult(res)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Upload failed.",
      )
    } finally {
      setUploading(false)
    }
  }

  function handleDownloadTemplate() {
    downloadTextFile("bulk-upload-template.csv", BULK_UPLOAD_CSV_TEMPLATE)
  }

  function handleDownloadCredentials() {
    if (!lastRealResult) return
    const rows = lastRealResult.created
      .filter((r) => r.temporaryPassword)
      .map((r) => [
        String(r.row),
        r.email,
        r.role,
        r.roles.join("|"),
        r.temporaryPassword ?? "",
      ])
    const header = ["row", "email", "role", "roles", "temporary_password"]
    const csv = [header, ...rows]
      .map((cols) => cols.map(csvEscape).join(","))
      .join("\n")
    const stamp = new Date().toISOString().replace(/[:.]/g, "-")
    downloadTextFile(`bulk-upload-credentials-${stamp}.csv`, csv)
  }

  const canDownloadCreds =
    lastRealResult !== null &&
    lastRealResult.created.some((r) => r.temporaryPassword)

  return (
    <main className="flex-1 p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to users
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-semibold">Bulk upload users</h1>
          <p className="text-sm text-muted-foreground">
            Upload a CSV spreadsheet to create many accounts at once. Each
            successful row gets a one-time temporary password you can
            distribute to the user.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">CSV template</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Required columns: <code>email</code>, <code>role</code>.
              Optional columns: <code>roles</code> (comma- or pipe-separated
              additional roles), <code>name</code>,{" "}
              <code>preferredName</code>.
            </p>
            <p>
              Valid roles: <code>admin</code>, <code>student</code>,{" "}
              <code>sponsor</code>, <code>instructor</code>. The primary
              role is always included in the stored roles list even if it
              is omitted from the <code>roles</code> column.
            </p>
            <Button variant="outline" onClick={handleDownloadTemplate}>
              <Download className="mr-2 h-4 w-4" /> Download template.csv
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const next = e.target.files?.[0] ?? null
                setFile(next)
                setResult(null)
                setError(null)
              }}
              className="block w-full text-sm file:mr-4 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-1.5 file:text-sm file:text-foreground hover:file:bg-accent"
            />
            {file ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileUp className="h-3.5 w-3.5" />
                {file.name} · {(file.size / 1024).toFixed(1)} KB
              </div>
            ) : null}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={dryRun}
                onChange={(e) => setDryRun(e.target.checked)}
              />
              <span>
                Dry run — validate only, don&apos;t create any accounts
                yet.
              </span>
            </label>
            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </div>
            ) : null}
            <div className="flex items-center gap-2">
              <Button disabled={!file || uploading} onClick={() => void handleSubmit()}>
                {uploading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <UploadCloud className="mr-2 h-4 w-4" />
                )}
                {dryRun ? "Run dry preview" : "Create users"}
              </Button>
              {canDownloadCreds ? (
                <Button variant="outline" onClick={handleDownloadCredentials}>
                  <Download className="mr-2 h-4 w-4" /> Download credentials
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {result ? <ResultPanel result={result} /> : null}
      </div>
    </main>
  )
}

function ResultPanel({ result }: { result: BulkUploadResult }) {
  const summaryBadge = useMemo(
    () => (result.dryRun ? "Dry run" : "Applied"),
    [result.dryRun],
  )
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            Summary <Badge variant="outline">{summaryBadge}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          <Stat label="Total rows" value={result.summary.total} />
          <Stat
            label={result.dryRun ? "Would create" : "Created"}
            value={result.summary.created}
            accent="text-emerald-700"
          />
          <Stat
            label="Skipped"
            value={result.summary.skipped}
            accent="text-amber-700"
          />
          <Stat
            label="Errors"
            value={result.summary.errors}
            accent="text-red-700"
          />
        </CardContent>
      </Card>

      {result.created.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {result.dryRun ? "Would create" : "Created"} (
              {result.created.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Row</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Temp password</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.created.map((r) => (
                  <TableRow key={`c-${r.row}`}>
                    <TableCell className="font-mono text-xs">{r.row}</TableCell>
                    <TableCell className="font-mono text-xs break-all">
                      {r.email}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {r.roles.map((role) => (
                          <Badge
                            key={role}
                            variant={role === r.role ? "secondary" : "outline"}
                          >
                            {role}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {r.temporaryPassword ? (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-900">
                          {r.temporaryPassword}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          — (dry run)
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {result.skipped.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Skipped ({result.skipped.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Row</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.skipped.map((r) => (
                  <TableRow key={`s-${r.row}`}>
                    <TableCell className="font-mono text-xs">{r.row}</TableCell>
                    <TableCell className="font-mono text-xs break-all">
                      {r.email}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                        {humanReason(r.reason)}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {result.errors.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Errors ({result.errors.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Row</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Raw</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.errors.map((r) => (
                  <TableRow key={`e-${r.row}`}>
                    <TableCell className="font-mono text-xs">{r.row}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                        <XCircle className="h-3.5 w-3.5 text-red-600" />
                        {humanReason(r.reason)}
                        {r.detail ? (
                          <span className="text-xs text-muted-foreground">
                            ({r.detail})
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {r.raw ? JSON.stringify(r.raw) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string
  value: number
  accent?: string
}) {
  return (
    <div className="rounded-md border bg-muted/30 px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-2xl font-semibold ${accent ?? ""}`}>{value}</div>
    </div>
  )
}

// ===== Helpers =====

function humanReason(code: string): string {
  switch (code) {
    case "missing_email":
      return "Missing email"
    case "invalid_email":
      return "Invalid email format"
    case "missing_role":
      return "Missing role"
    case "invalid_role":
      return "Invalid role"
    case "invalid_roles":
      return "Invalid entry in roles column"
    case "email_in_use":
      return "Email already in use"
    case "duplicate_in_csv":
      return "Duplicate email within this CSV"
    case "create_failed":
      return "Create failed (see detail)"
    case "csv_parse_failed":
      return "Could not parse CSV"
    default:
      return code
  }
}

// Minimal CSV quoting: wrap fields that contain commas / quotes / newlines
// in double quotes and double-up embedded quotes.
function csvEscape(v: string): string {
  if (/[",\n\r]/.test(v)) {
    return `"${v.replace(/"/g, '""')}"`
  }
  return v
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
