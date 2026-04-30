"use client"

import { UsersListView } from "@/features/users/components/users-list-view"

export default function AdminAllUsersPage() {
  return (
    <UsersListView
      title="All users"
      subtitle="Browse every account. Use the role filter or the dedicated sub-pages for a focused view."
      showRoleSelect
      newUserDefaultRole="student"
    />
  )
}
