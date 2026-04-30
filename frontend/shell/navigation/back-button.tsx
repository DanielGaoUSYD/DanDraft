"use client"

import { ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

export function BackButton() {
  const handleBack = () => {
    if (typeof window !== "undefined") {
      window.history.back()
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleBack}
      className="h-8 w-8 text-muted-foreground hover:text-foreground"
      aria-label="Go Back"
    >
      <ChevronLeft className="h-5 w-5" />
    </Button>
  )
}
