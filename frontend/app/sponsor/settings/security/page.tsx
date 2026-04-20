import { redirect } from "next/navigation"

export default function SponsorSettingsSecurityRedirect() {
  redirect("/sponsor/profile/change-password")
}
