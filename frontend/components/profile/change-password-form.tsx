"use client"

// Change-password form component. Enforces matching confirmation and a
// minimum length of 8 characters. On success, it briefly confirms and
// redirects back to the profile page.

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError } from "@/lib/api/client"
import { changePassword } from "@/lib/api/users"

type Props = {
  backHref: string // /<role>/profile
}

export function ChangePasswordForm({ backHref }: Props) {
  const router = useRouter()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirmNext, setConfirmNext] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const mismatch = next.length > 0 && confirmNext.length > 0 && next !== confirmNext
  const tooShort = next.length > 0 && next.length < 8
  const canSubmit =
    current.length > 0 &&
    next.length >= 8 &&
    next === confirmNext &&
    !submitting

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    setError(null)
    try {
      await changePassword({ currentPassword: current, newPassword: next })
      setSuccess(true)
      setCurrent("")
      setNext("")
      setConfirmNext("")
      // Short delay before redirecting so the success toast is visible.
      setTimeout(() => router.push(backHref), 1500)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to update password.",
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex-1 p-6">
      <div className="mx-auto max-w-lg space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to profile
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ShieldCheck className="h-5 w-5 text-primary" />
              Change password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="space-y-1.5">
                <Label htmlFor="current">Current password</Label>
                <Input
                  id="current"
                  type="password"
                  autoComplete="current-password"
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new">New password</Label>
                <Input
                  id="new"
                  type="password"
                  autoComplete="new-password"
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                  required
                />
                {tooShort ? (
                  <p className="text-xs text-red-600">
                    At least 8 characters.
                  </p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">Confirm new password</Label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmNext}
                  onChange={(e) => setConfirmNext(e.target.value)}
                  required
                />
                {mismatch ? (
                  <p className="text-xs text-red-600">
                    Passwords do not match.
                  </p>
                ) : null}
              </div>

              {error ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </div>
              ) : null}

              {success ? (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                  Password updated. Redirecting...
                </div>
              ) : null}

              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" disabled={!canSubmit}>
                  {submitting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Update password
                </Button>
                <Link href={backHref}>
                  <Button type="button" variant="outline" disabled={submitting}>
                    Cancel
                  </Button>
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
