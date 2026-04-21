import { redirect } from "next/navigation"

// Sidebar linked here before the sub-pages existed; keep URL stable via redirect.
export default function StudentMyTeamUpdatesPage() {
  redirect("/student/my-team")
}
