import { redirect } from "next/navigation"

// The legacy /admin/students mock page has been superseded by /admin/users/students.
export default function AdminStudentsRedirect() {
  redirect("/admin/users/students")
}
