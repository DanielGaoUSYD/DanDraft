"use client"

import { UsersListView } from "@/components/admin/users-list-view"

export default function AdminAdminsPage() {
  return (
    <UsersListView
      title="Admins"
      subtitle="Users with admin privileges. Be careful who you promote."
      roleFilter="admin"
      newUserDefaultRole="admin"
      lockNewUserRole
    />
  )
}
