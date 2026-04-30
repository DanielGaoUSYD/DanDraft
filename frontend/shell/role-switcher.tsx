"use client"

// RoleSwitcher
//
// Lets a multi-role user flip between role-specific UI shells without
// logging out and back in. Backed entirely by the client-side session:
//   - `useStoredRoles()` returns the full permission set baked into the JWT
//     at login time (persisted as JSON in localStorage).
//   - `useStoredRole()` returns the "active" role — the one that drives the
//     sidebar, route-shell and landing page.
//
// Switching just rewrites `ROLE_STORAGE_KEY` and navigates to the new
// role's landing page. The JWT itself is unchanged, so backend authz
// already accepts the user's full `roles[]` — no server round-trip
// required. We use `window.location.assign` instead of Next's router so
// the new layout (admin vs sponsor vs student vs instructor) mounts
// cleanly and `useSyncExternalStore` picks up the new value on next boot.

import { Check, UserCog } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  landingPathForRole,
  type UserRole,
} from "@/lib/api/auth"
import { ROLE_STORAGE_KEY } from "@/lib/api/client"
import {
  useStoredRole,
  useStoredRoles,
} from "@/lib/hooks/use-stored-session"

// Human-readable label for the menu. Kept tiny on purpose — a full i18n
// pass would relocate this to the locale bundle.
const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  sponsor: "Sponsor",
  instructor: "Instructor",
  student: "Student",
}

export function RoleSwitcher() {
  const activeRole = useStoredRole()
  const roles = useStoredRoles()

  // No UI at all for single-role accounts: the switcher only adds value
  // when there's more than one option. Also skip before hydration
  // (`activeRole` is null on the server) so the button doesn't flash in
  // and out on first paint.
  if (!activeRole) return null
  if (!roles || roles.length <= 1) return null

  function handleSelect(role: UserRole) {
    if (role === activeRole) return
    if (typeof window === "undefined") return
    window.localStorage.setItem(ROLE_STORAGE_KEY, role)
    // Full navigation (not router.push) so the matching layout tree
    // mounts fresh and the new role's sidebar / shell shows up without
    // partial hydration quirks.
    window.location.assign(landingPathForRole(role))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <UserCog className="h-4 w-4" />
          <span className="hidden sm:inline">
            Viewing as: {ROLE_LABELS[activeRole]}
          </span>
          <span className="sm:hidden">{ROLE_LABELS[activeRole]}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Switch view</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {roles.map((r) => {
          const checked = r === activeRole
          return (
            <DropdownMenuItem
              key={r}
              onClick={() => handleSelect(r)}
              // Keep the menu visually consistent: the active row stays
              // selectable (no-op) instead of being disabled, so the
              // check-icon hit target stays the same size as siblings.
              className="flex items-center justify-between"
            >
              <span>{ROLE_LABELS[r]}</span>
              {checked ? (
                <Check className="h-4 w-4 text-muted-foreground" />
              ) : null}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
