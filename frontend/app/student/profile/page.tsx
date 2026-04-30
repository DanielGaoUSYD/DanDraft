"use client"

import { ProfileView } from "@/features/profile/components/profile-view"

export default function StudentProfilePage() {
  return (
    <ProfileView
      role="student"
      changePasswordHref="/student/profile/change-password"
    />
  )
}
