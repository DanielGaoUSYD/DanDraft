"use client"

import { useState, type FormEvent } from "react"
import { ChevronLeft, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { login, landingPathForRole } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({ email: "", password: "" })
  // Local UI state during login: submitting flag + inline error message
  // (no toast, to keep the page self-contained).
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMessage("")
    try {
      const { user } = await login(formData.email.trim(), formData.password)
      // Route to the role-specific dashboard returned by the backend;
      // the page does not decide routing on its own.
      window.location.href = landingPathForRole(user.role)
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Login failed"
      setErrorMessage(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0f1e35] text-white flex flex-col">
      {/* Header */}
      <header className="w-full py-5 px-8 flex items-center gap-3 border-b border-white/10">
        <button
          onClick={() => window.location.href = "/"}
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
      <main className="flex-1 flex flex-col items-center justify-center px-8 py-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-light text-white">Welcome back</h1>
            <p className="text-white/40 text-sm">Login to your account to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label className="text-sm text-white/60">Email address</Label>
              <Input
                type="email"
                required
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-11 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#4A90D9] focus:ring-[#4A90D9]"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm text-white/60">Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="h-11 bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-[#4A90D9] pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMessage ? (
              <p className="rounded-md border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {errorMessage}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 text-base bg-[#4A90D9] hover:bg-[#3A7BC8] text-white mt-2 disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Login"}
            </Button>
          </form>


        </div>
      </main>
    </div>
  )
}
