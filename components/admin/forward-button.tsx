"use client"

import { ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ForwardButton() {
  const handleForward = () => {
    if (typeof window !== "undefined") {
      window.history.forward()
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleForward}
      className="h-8 w-8 text-muted-foreground hover:text-foreground"
      aria-label="Go Forward"
    >
      <ChevronRight className="h-5 w-5" />
    </Button>
  )
}
