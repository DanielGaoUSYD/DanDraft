"use client"

import { UsersListView } from "@/features/users/components/users-list-view"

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
