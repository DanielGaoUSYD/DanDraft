"use client"

import { UsersListView } from "@/features/users/components/users-list-view"

export default function AdminStudentsPage() {
  return (
    <UsersListView
      title="Students"
      subtitle="All student accounts."
      roleFilter="student"
      newUserDefaultRole="student"
      lockNewUserRole
    />
  )
}
