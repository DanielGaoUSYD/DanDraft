"use client"

import { ProfileView } from "@/features/profile/components/profile-view"

export default function SponsorProfilePage() {
  return (
    <ProfileView
      role="sponsor"
      changePasswordHref="/sponsor/profile/change-password"
    />
  )
}
