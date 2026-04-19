"use client"

import { useRouter } from "next/navigation"
import { ChevronLeft, Globe, LogIn } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function GetStartedPage() {
  const router = useRouter()

  const handleTourist = () => {
    window.open("http://localhost:5173/public_facing_page", "_blank")
  }

  const handleLogin = () => {
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-[#0f1e35] text-white flex flex-col">
      {/* Header */}
      <header className="w-full py-5 px-8 flex items-center gap-3 border-b border-white/10">
        <button
          onClick={() => router.push("/")}
          className="p-1 rounded hover:bg-white/10 transition-colors mr-2"
          aria-label="Back"
        >
          <ChevronLeft className="h-5 w-5 text-white/60" />
        </button>
        <img
          src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Image%202026-3-30%20at%2015.47-HfDzeWnsIL4qQvhOuiKcBceBioItaJ.jpeg"
          alt="University of Sydney Logo"
          className="w-9 h-9 rounded-full object-cover object-top"
        />
        <span className="text-sm text-white/70">The University of Sydney</span>
      </header>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center px-8 text-center gap-8">
        <div className="space-y-3">
          <h1 className="text-3xl md:text-4xl font-light leading-tight text-white">
            How would you like to continue?
          </h1>
          <p className="text-white/50 text-base max-w-md leading-relaxed">
            Choose an option to explore the system or log in to your account.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-md">
          <Button
            onClick={handleTourist}
            variant="outline"
            className="flex-1 h-14 text-base bg-transparent border-white/20 hover:bg-white/10 hover:border-white/30 text-white rounded-md gap-2"
          >
            <Globe className="h-5 w-5" />
            Tourist
          </Button>
          <Button
            onClick={handleLogin}
            className="flex-1 h-14 text-base bg-[#4A90D9] hover:bg-[#3A7BC8] text-white rounded-md gap-2"
          >
            <LogIn className="h-5 w-5" />
            Log in
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-5 px-8 text-center border-t border-white/10">
        <p className="text-xs text-white/30">2026 The University of Sydney. All rights reserved.</p>
      </footer>
    </div>
  )
}
