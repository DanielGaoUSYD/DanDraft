"use client"

import { UsersListView } from "@/features/users/components/users-list-view"

export default function AdminSponsorsPage() {
  return (
    <UsersListView
      title="Sponsors"
      subtitle="All sponsor accounts. New sponsors added here get a sponsorNo automatically."
      roleFilter="sponsor"
      newUserDefaultRole="sponsor"
      lockNewUserRole
    />
  )
}
