import { redirect } from "next/navigation"

// The legacy path has moved to /admin/users. This stub keeps old
// bookmarks and inbound links working by redirecting to the new page.
export default function UserManagementRedirect() {
  redirect("/admin/users")
}
