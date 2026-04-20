"use client"

import { ProfileView } from "@/components/profile/profile-view"

export default function AdminProfilePage() {
  return (
    <ProfileView
      role="admin"
      changePasswordHref="/admin/profile/change-password"
    />
  )
}
