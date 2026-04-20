import { redirect } from "next/navigation"

// The legacy /admin/sponsor/project mock page has been superseded by /admin/users/sponsors.
export default function AdminSponsorProjectRedirect() {
  redirect("/admin/users/sponsors")
}
