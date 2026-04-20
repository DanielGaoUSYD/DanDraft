"use client"

import { ProfileView } from "@/components/profile/profile-view"

export default function SponsorProfilePage() {
  return (
    <ProfileView
      role="sponsor"
      changePasswordHref="/sponsor/profile/change-password"
    />
  )
}
