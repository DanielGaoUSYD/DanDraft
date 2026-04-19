// Capstone Project Types

export interface Sponsor {
  id: string
  name: string
  company: string
  email: string
}

export interface CapstoneProject {
  id: string
  title: string
  description: string
  curriculum: string
  sponsor: Sponsor
  status: "pending" | "in-progress" | "completed"
  teamAssigned: string | null
  startDate: string
  endDate: string
  isOwn: boolean
}

// Tutorial Types
export interface Tutor {
  id: string
  name: string
  email: string
}

export interface Tutorial {
  id: string
  curriculum: string
  tutorialGroup: string
  tutor: Tutor
  dayOfWeek: string
  time: string
  location: string
  capacity: number
  enrolled: number
  isOwn: boolean
}
