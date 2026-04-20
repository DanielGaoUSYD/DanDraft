"use client"

// SSR-safe accessors for the login-state values that live in localStorage.
//
// Why this file exists:
//   - Several pages need the signed-in user's email / role / name / id to
//     render headers, permissions, etc.
//   - Reading `localStorage` at render time causes a hydration mismatch
//     (server renders null, client renders the stored value).
//   - The obvious fix (`useEffect(() => setX(getStoredX()), [])`) trips the
//     `react-hooks/set-state-in-effect` rule introduced in the latest
//     eslint-plugin-react-hooks, which our CI treats as an error.
//   - `useSyncExternalStore` is React's intended primitive for bridging
//     external mutable data (localStorage included) into the render tree.
//     It produces the same "null on server, real value after hydration"
//     UX without any setState-in-effect pattern.
//
// The `subscribe` function is a no-op: the login page navigates away after
// writing these keys, so within the lifetime of a rendered dashboard page
// they do not change. If we ever need live cross-tab updates, swap
// `subscribeNoop` for a listener on window's `storage` event.

import { useSyncExternalStore } from "react"
import {
  EMAIL_STORAGE_KEY,
  ROLE_STORAGE_KEY,
  USER_ID_STORAGE_KEY,
} from "@/lib/api/client"
import {
  NAME_STORAGE_KEY,
  ROLES_STORAGE_KEY,
  type UserRole,
} from "@/lib/api/auth"

// No-op subscription. `useSyncExternalStore` requires a function but we do
// not need to react to changes after the initial client read.
function subscribeNoop(): () => void {
  return () => {}
}

function readKey(key: string): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(key)
}

// Server snapshot: always null so SSR output matches "logged out" state and
// hydration only flips to the real value on the client.
const serverSnapshot = (): null => null

export function useStoredEmail(): string | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => readKey(EMAIL_STORAGE_KEY),
    serverSnapshot,
  )
}

export function useStoredRole(): UserRole | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => readKey(ROLE_STORAGE_KEY) as UserRole | null,
    serverSnapshot,
  )
}

export function useStoredName(): string | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => readKey(NAME_STORAGE_KEY),
    serverSnapshot,
  )
}

export function useStoredUserId(): string | null {
  return useSyncExternalStore(
    subscribeNoop,
    () => readKey(USER_ID_STORAGE_KEY),
    serverSnapshot,
  )
}

// useSyncExternalStore compares snapshots by reference, so we must return
// the same array instance for the same stored JSON. Cache by the raw string.
const EMPTY_ROLES: UserRole[] = Object.freeze([]) as unknown as UserRole[]
let cachedRolesKey: string | null = null
let cachedRolesValue: UserRole[] = EMPTY_ROLES

function readRolesSnapshot(): UserRole[] {
  if (typeof window === "undefined") return EMPTY_ROLES
  const raw = window.localStorage.getItem(ROLES_STORAGE_KEY)
  if (raw === cachedRolesKey) return cachedRolesValue
  cachedRolesKey = raw
  if (!raw) {
    cachedRolesValue = EMPTY_ROLES
    return cachedRolesValue
  }
  try {
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      cachedRolesValue = parsed.filter(
        (r): r is UserRole =>
          r === "admin" ||
          r === "student" ||
          r === "sponsor" ||
          r === "instructor",
      )
      return cachedRolesValue
    }
  } catch {
    // fall through
  }
  cachedRolesValue = EMPTY_ROLES
  return cachedRolesValue
}

const serverRolesSnapshot = (): UserRole[] => EMPTY_ROLES

/**
 * Full persisted roles list. Stable across renders (snapshot is cached by
 * the underlying JSON string) so `useSyncExternalStore` treats identical
 * content as "no change". Returns an empty array for logged-out users.
 */
export function useStoredRoles(): UserRole[] {
  return useSyncExternalStore(
    subscribeNoop,
    readRolesSnapshot,
    serverRolesSnapshot,
  )
}
