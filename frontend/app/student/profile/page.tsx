"use client"

import { ProfileView } from "@/components/profile/profile-view"

export default function StudentProfilePage() {
  return (
    <ProfileView
      role="student"
      changePasswordHref="/student/profile/change-password"
    />
  )
}
