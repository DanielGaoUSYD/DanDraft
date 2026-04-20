import { redirect } from "next/navigation"

// Legacy path /admin/user-management/[id] has been migrated to /admin/users/[id].
export default async function UserManagementEditRedirect({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/admin/users/${id}`)
}
