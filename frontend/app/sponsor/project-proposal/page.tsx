"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Plus, FileText, Eye, Edit } from "lucide-react"

const proposals = [
  {
    id: 1,
    title: "AI-Powered Student Support System",
    description: "Develop an AI chatbot for student inquiries",
    status: "Submitted",
    submittedDate: "2026-03-15",
  },
  {
    id: 2,
    title: "Campus Energy Monitoring Dashboard",
    description: "Real-time energy consumption tracking system",
    status: "Under Review",
    submittedDate: "2026-03-10",
  },
  {
    id: 3,
    title: "Mobile App for Course Registration",
    description: "Streamlined mobile course registration experience",
    status: "Approved",
    submittedDate: "2026-03-05",
  },
]

export default function ProjectProposalPage() {
  const [searchTerm, setSearchTerm] = useState("")

  const filteredProposals = proposals.filter(
    (proposal) =>
      proposal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proposal.description.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Submitted":
        return <Badge variant="secondary">{status}</Badge>
      case "Under Review":
        return <Badge className="bg-yellow-100 text-yellow-800">{status}</Badge>
      case "Approved":
        return <Badge className="bg-green-100 text-green-800">{status}</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  return (
    <main className="flex-1 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Project Proposal</h1>
        <p className="text-muted-foreground">Submit and manage your project proposals</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">My Proposals</CardTitle>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              New Proposal
            </Button>
          </div>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search proposals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProposals.map((proposal) => (
                <TableRow key={proposal.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      {proposal.title}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {proposal.description}
                  </TableCell>
                  <TableCell>{getStatusBadge(proposal.status)}</TableCell>
                  <TableCell>{proposal.submittedDate}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon">
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  )
}
