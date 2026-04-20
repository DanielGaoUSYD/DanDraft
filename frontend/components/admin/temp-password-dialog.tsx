"use client"

// Reusable "one-time temporary password" dialog, used by admin flows that
// provision credentials on the server:
//   1) /admin/users/* new-user flow (NewUserDialog renders its own variant today;
//      may be unified later).
//   2) /admin/projects/proposal approve-guest flow -> sponsor account auto-created.
// The password is only displayed while the dialog is open; it is never persisted
// in localStorage/sessionStorage.

import { useState } from "react"
import { Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function TempPasswordDialog({
  open,
  title,
  description,
  email,
  temporaryPassword,
  onClose,
}: {
  open: boolean
  title: string
  description?: string
  email: string
  temporaryPassword: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(temporaryPassword)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* Clipboard permission denied: admin can still select the text manually. */
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        <div className="grid gap-3 py-2">
          <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <div className="text-xs text-muted-foreground">Email</div>
            <div className="font-mono break-all">{email}</div>
          </div>
          <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
            <div className="text-xs text-amber-700">
              Temporary password (one-time)
            </div>
            <div className="flex items-center gap-2">
              <code className="font-mono break-all text-amber-900">
                {temporaryPassword}
              </code>
              <Button size="sm" variant="outline" onClick={() => void handleCopy()}>
                <Copy className="mr-1 h-3.5 w-3.5" />
                {copied ? "Copied" : "Copy"}
              </Button>
            </div>
            <p className="mt-2 text-xs text-amber-700">
              Give this to the user via a secure channel. The server also logs
              it once; closing this dialog will not show it again.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
