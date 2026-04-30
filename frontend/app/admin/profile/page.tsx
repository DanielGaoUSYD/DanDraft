"use client"

import { ProfileView } from "@/features/profile/components/profile-view"

export default function AdminProfilePage() {
  return (
    <ProfileView
      role="admin"
      changePasswordHref="/admin/profile/change-password"
    />
  )
}
