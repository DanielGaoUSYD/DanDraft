"use client"

// New-user dialog. Intentionally minimal (email + role + optional name);
// for detailed profile fields, edit the user at /admin/users/[id] after
// creation.
//
// On success the one-time temporary password is displayed so the admin can
// copy it; it is never written to localStorage.

import { useState } from "react"
import { Loader2, Copy, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError } from "@/lib/api/client"
import type { UserRole } from "@/lib/api/auth"
import {
  adminCreateUser,
  type AdminCreateUserResponse,
} from "@/lib/api/users"

const ROLE_OPTIONS: UserRole[] = ["admin", "instructor", "sponsor", "student"]

export function NewUserDialog({
  defaultRole,
  lockRole,
  onClose,
  onCreated,
}: {
  defaultRole: UserRole
  lockRole?: boolean
  onClose: () => void
  onCreated: (res: AdminCreateUserResponse) => void
}) {
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState<UserRole>(defaultRole)
  // Additional roles the new account should hold alongside the primary
  // role. Primary role is implicit (always granted) so it is not shown as
  // a toggle here.
  const [extraRoles, setExtraRoles] = useState<UserRole[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Holds the creation result briefly so the admin can copy the temporary
  // password before manually closing the dialog.
  const [created, setCreated] = useState<AdminCreateUserResponse | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleSubmit() {
    setError(null)
    if (!email.trim()) {
      setError("Email is required.")
      return
    }
    setSaving(true)
    try {
      const resp = await adminCreateUser({
        email: email.trim(),
        role,
        // Merge primary + extras; backend normalises further but sending a
        // clean list keeps request bodies predictable.
        roles: [role, ...extraRoles.filter((r) => r !== role)],
        name: name.trim() || undefined,
      })
      setCreated(resp)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Create failed.",
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleCopy() {
    if (!created) return
    try {
      await navigator.clipboard.writeText(created.temporaryPassword)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* Clipboard permission denied: admin can still select the text manually. */
    }
  }

  function handleDone() {
    // Only notify the parent once the admin clicks "Done", so the list
    // refresh + flash message don't fire while the password is still visible.
    if (created) onCreated(created)
    else onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && handleDone()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {created ? "User created" : "New user"}
          </DialogTitle>
          <DialogDescription>
            {created
              ? "Copy the temporary password now — it is shown once."
              : "A one-time password will be generated and shown next screen."}
          </DialogDescription>
        </DialogHeader>

        {!created ? (
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Name (optional)</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                disabled={lockRole}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm disabled:opacity-60"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              {lockRole ? (
                <p className="text-xs text-muted-foreground">
                  Role is fixed for this page.
                </p>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Additional roles (optional)</Label>
              <div className="flex flex-wrap gap-3 rounded-md border bg-muted/30 p-2 text-sm">
                {ROLE_OPTIONS.filter((r) => r !== role).map((r) => {
                  const checked = extraRoles.includes(r)
                  return (
                    <label
                      key={r}
                      className="inline-flex cursor-pointer items-center gap-1.5"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          setExtraRoles((prev) =>
                            e.target.checked
                              ? Array.from(new Set([...prev, r]))
                              : prev.filter((x) => x !== r),
                          )
                        }
                      />
                      <span>{r}</span>
                    </label>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Grants extra permissions on top of the primary role above.
                The account will land on the primary role&apos;s page after
                login.
              </p>
            </div>
            {error ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-3 py-2">
            <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
              <div className="text-xs text-muted-foreground">Email</div>
              <div className="font-mono break-all">{created.user.email}</div>
            </div>
            <div className="rounded-md border bg-amber-50 px-3 py-2 text-sm">
              <div className="text-xs text-amber-700">
                Temporary password (one-time)
              </div>
              <div className="flex items-center gap-2">
                <code className="font-mono break-all text-amber-900">
                  {created.temporaryPassword}
                </code>
                <Button size="sm" variant="outline" onClick={() => void handleCopy()}>
                  <Copy className="mr-1 h-3.5 w-3.5" />
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <p className="mt-2 text-xs text-amber-700">
                Give this to the user via a secure channel; they should change it
                after first login. Server logs this once and will not show it again.
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          {!created ? (
            <>
              <Button variant="outline" onClick={onClose} disabled={saving}>
                <X className="mr-2 h-4 w-4" /> Cancel
              </Button>
              <Button onClick={() => void handleSubmit()} disabled={saving}>
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Create
              </Button>
            </>
          ) : (
            <Button onClick={handleDone}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
