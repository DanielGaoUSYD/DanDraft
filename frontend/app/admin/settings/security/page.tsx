import { redirect } from "next/navigation"

export default function AdminSettingsSecurityRedirect() {
  redirect("/admin/profile/change-password")
}
