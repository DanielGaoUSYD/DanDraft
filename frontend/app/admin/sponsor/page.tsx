import { redirect } from "next/navigation"

// Only Feedback remains under /admin/sponsor, so redirect the hub route to
// Users > Sponsors. This better matches a "people-centric" navigation model.
export default function AdminSponsorHubRedirect() {
  redirect("/admin/users/sponsors")
}
