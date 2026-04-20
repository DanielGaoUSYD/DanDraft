// Placeholder view for admin modules that haven't been implemented yet.
// Using a dedicated page avoids dead links in the sidebar that look broken.
// Upcoming modules (Capstone Teams / Sponsor Feedback / Progress tracking,
// etc.) are tracked in HANDOFF.md.

import { ClipboardList } from "lucide-react"

export function ComingSoon({
  title,
  description,
}: {
  title: string
  description?: string
}) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="max-w-md rounded-lg border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <ClipboardList className="h-6 w-6 text-muted-foreground" />
        </div>
        <h1 className="mb-2 text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">
          {description ??
            "This section is reserved for a future module. Check HANDOFF.md for the current roadmap."}
        </p>
      </div>
    </main>
  )
}
