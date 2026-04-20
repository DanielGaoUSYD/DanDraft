"use client"

// Shared pagination bar used by every list page. Renders "Page X / Y"
// with Prev/Next buttons. Page size isn't switchable here (the app uses a
// uniform 20/page); add a pageSize selector later if needed.

import { Button } from "@/components/ui/button"

export type PaginationProps = {
  page: number
  totalPages: number
  onChange: (next: number) => void
  disabled?: boolean
  className?: string
  // Optional trailing text such as "42 result(s)". When absent, only the
  // page counter is shown.
  summary?: string
}

export function Pagination({
  page,
  totalPages,
  onChange,
  disabled,
  className,
  summary,
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages)
  const canPrev = page > 1 && !disabled
  const canNext = page < safeTotal && !disabled

  return (
    <div
      className={
        "mt-4 flex items-center justify-between text-sm text-muted-foreground " +
        (className ?? "")
      }
    >
      <span>
        {summary ? `${summary} · ` : ""}Page {page} / {safeTotal}
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={!canPrev}
          onClick={() => onChange(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!canNext}
          onClick={() => onChange(Math.min(safeTotal, page + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

// Unified per-page size shared by every list view.
export const DEFAULT_PAGE_SIZE = 20
