"use client"

import { ProfileView } from "@/features/profile/components/profile-view"

export default function InstructorProfilePage() {
  return (
    <ProfileView
      role="instructor"
      changePasswordHref="/instructor/profile/change-password"
    />
  )
}
