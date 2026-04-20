import { redirect } from "next/navigation"

// Redirect the legacy Settings > Profile route to the unified My Profile
// page so we don't maintain two parallel UIs.
export default function AdminSettingsProfileRedirect() {
  redirect("/admin/profile")
}
