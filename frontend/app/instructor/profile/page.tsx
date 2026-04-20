"use client"

import { ProfileView } from "@/components/profile/profile-view"

export default function InstructorProfilePage() {
  return (
    <ProfileView
      role="instructor"
      changePasswordHref="/instructor/profile/change-password"
    />
  )
}
