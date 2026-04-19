"use client"

import { Button } from "@/components/ui/button"

export default function WelcomePage() {
  return (
    <div data-testid="app-root" className="min-h-screen bg-[#0f1e35] text-white flex flex-col">
      {/* Header */}
      <header className="w-full py-5 px-8 flex items-center gap-3 border-b border-white/10">
        <img
          src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Image%202026-3-30%20at%2015.47-HfDzeWnsIL4qQvhOuiKcBceBioItaJ.jpeg"
          alt="University of Sydney Logo"
          className="w-9 h-9 rounded-full object-cover object-top"
        />
        <span className="text-sm text-white/70">The University of Sydney</span>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-8">
        <h1 className="text-4xl md:text-5xl font-light leading-tight text-balance text-white">
          Capstone Administration System
        </h1>
        <p className="text-white/50 text-base max-w-md leading-relaxed">
          A unified platform for managing capstone projects across students, staff, and sponsors.
        </p>
        <Button
          onClick={() => window.location.href = "/get-started"}
          className="px-10 h-12 text-base bg-[#4A90D9] hover:bg-[#3A7BC8] text-white rounded-md"
        >
          Get Started
        </Button>
      </main>

      {/* Footer */}
      <footer className="py-5 px-8 text-center border-t border-white/10">
        <p className="text-xs text-white/30">2026 The University of Sydney. All rights reserved.</p>
      </footer>
    </div>
  )
}
