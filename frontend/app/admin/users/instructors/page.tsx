"use client"

import { UsersListView } from "@/components/admin/users-list-view"

export default function AdminInstructorsPage() {
  return (
    <UsersListView
      title="Instructors"
      subtitle="All instructor accounts."
      roleFilter="instructor"
      newUserDefaultRole="instructor"
      lockNewUserRole
    />
  )
}
