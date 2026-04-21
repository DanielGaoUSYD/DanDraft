import { redirect } from "next/navigation"

// Common mistaken path → canonical sponsor proposal list.
export default function SponsorProjectsAliasPage() {
  redirect("/sponsor/project-proposal")
}
