// Tutorial Details Types
export interface TutorialDetails {
  id: string
  tranche: string
  class: string
  tutorialGroup: string
  deliveryMode: "Online" | "In-Person" | "Hybrid"
  instructor: string
}

// Team Member Types
export interface TeamMember {
  id: string
  name: string
  gender: "M" | "F" | "Other"
  email: string
}

// Capstone Team Types
export interface CapstoneTeam {
  id: string
  teamsLetter: string
  teamName: string
  projectAssigned: string
  projectId?: string
  sponsor: string
  teamSize: number
  averageWAN: number
  members: TeamMember[]
  instructor: string
}

// Dashboard Summary Types
export interface DashboardSummary {
  totalTeams: number
  totalStudents: number
  activeProjects: number
  pendingReviews: number
}
