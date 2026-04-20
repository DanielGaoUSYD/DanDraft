"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, MapPin, Video, ChevronLeft, ChevronRight } from "lucide-react"

type Event = {
  id: number
  title: string
  date: string
  time: string
  type: "Online" | "In-Person"
  location?: string
  description: string
  dayOfWeek: number // 0 = Mon, 6 = Sun
}

// Reference week 0 anchored on Monday 2026-03-30.
const BASE_MONDAY = new Date("2026-03-30")

function getMondayOfWeek(weekOffset: number): Date {
  const d = new Date(BASE_MONDAY)
  d.setDate(d.getDate() + weekOffset * 7)
  return d
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("en-AU", { day: "2-digit", month: "short", year: "numeric" })
}

function getWeekDates(weekOffset: number): Date[] {
  const monday = getMondayOfWeek(weekOffset)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    return d
  })
}

function toDateString(d: Date): string {
  return d.toISOString().split("T")[0]
}

// Mock events spanning multiple weeks, expressed as day offsets from the anchor week.
const allEvents: Event[] = [
  // Week 0 (2026-03-30)
  {
    id: 1,
    title: "Kick-off Meeting - Team Alpha",
    date: toDateString(new Date("2026-03-30")),
    time: "10:00 AM - 11:00 AM",
    type: "Online",
    description: "Initial project kick-off with the team",
    dayOfWeek: 0,
  },
  {
    id: 2,
    title: "Sponsor Orientation",
    date: toDateString(new Date("2026-04-01")),
    time: "2:00 PM - 3:30 PM",
    type: "In-Person",
    location: "Room 201, Business School",
    description: "Orientation session for all sponsors",
    dayOfWeek: 2,
  },
  // Week 1 (2026-04-06)
  {
    id: 3,
    title: "Project Review Meeting - Team Alpha",
    date: toDateString(new Date("2026-04-07")),
    time: "10:00 AM - 11:00 AM",
    type: "Online",
    description: "Weekly project progress review",
    dayOfWeek: 1,
  },
  {
    id: 4,
    title: "Sponsor Workshop",
    date: toDateString(new Date("2026-04-10")),
    time: "2:00 PM - 4:00 PM",
    type: "In-Person",
    location: "Room 301, Engineering Building",
    description: "Workshop on effective mentoring strategies",
    dayOfWeek: 4,
  },
  // Week 2 (2026-04-13)
  {
    id: 5,
    title: "Mid-Semester Check-in",
    date: toDateString(new Date("2026-04-14")),
    time: "9:00 AM - 10:00 AM",
    type: "Online",
    description: "Mid-semester project status update",
    dayOfWeek: 1,
  },
  {
    id: 6,
    title: "Final Presentation - Team Beta",
    date: toDateString(new Date("2026-04-15")),
    time: "9:00 AM - 10:30 AM",
    type: "Online",
    description: "Final project presentation and demonstration",
    dayOfWeek: 2,
  },
  {
    id: 7,
    title: "Networking Event",
    date: toDateString(new Date("2026-04-17")),
    time: "5:00 PM - 7:00 PM",
    type: "In-Person",
    location: "University Hall",
    description: "Connect with students and other sponsors",
    dayOfWeek: 4,
  },
]

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export default function SchedulePage() {
  const [weekOffset, setWeekOffset] = useState(0)

  const weekDates = getWeekDates(weekOffset)
  const monday = weekDates[0]
  const sunday = weekDates[6]

  const weekEvents = allEvents.filter((e) =>
    e.date >= toDateString(monday) && e.date <= toDateString(sunday)
  )

  return (
    <main className="flex-1 p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Schedule</h1>
        <p className="text-muted-foreground">View your weekly meetings and events</p>
      </div>

      {/* Week selector */}
      <div className="flex items-center justify-between mb-6 bg-muted/40 rounded-lg px-4 py-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setWeekOffset((w) => w - 1)}
          className="h-8 w-8"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <div className="text-center">
          <p className="font-medium text-foreground">
            {formatDate(monday)} &mdash; {formatDate(sunday)}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {weekOffset === 0 ? "This Week" : weekOffset === 1 ? "Next Week" : weekOffset === -1 ? "Last Week" : `Week ${weekOffset > 0 ? "+" : ""}${weekOffset}`}
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setWeekOffset((w) => w + 1)}
          className="h-8 w-8"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Day-by-day view */}
      <div className="space-y-4">
        {weekDates.map((date, idx) => {
          const dateStr = toDateString(date)
          const dayEvents = weekEvents.filter((e) => e.date === dateStr)

          return (
            <div key={dateStr} className="flex gap-4">
              {/* Day label */}
              <div className="w-14 shrink-0 pt-1 text-right">
                <p className="text-sm font-medium text-foreground">{DAY_LABELS[idx]}</p>
                <p className="text-xs text-muted-foreground">
                  {date.getDate()} {date.toLocaleDateString("en-AU", { month: "short" })}
                </p>
              </div>

              {/* Divider */}
              <div className="flex flex-col items-center">
                <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dayEvents.length > 0 ? "bg-primary" : "bg-border"}`} />
                {idx < 6 && <div className="w-px flex-1 bg-border mt-1" />}
              </div>

              {/* Events */}
              <div className="flex-1 pb-4 space-y-2">
                {dayEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic pt-1">No events</p>
                ) : (
                  dayEvents.map((event) => (
                    <Card key={event.id} className="border shadow-sm">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base leading-snug">{event.title}</CardTitle>
                          <Badge variant={event.type === "Online" ? "secondary" : "outline"} className="shrink-0">
                            {event.type === "Online" ? (
                              <span className="flex items-center gap-1">
                                <Video className="h-3 w-3" />
                                {event.type}
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {event.type}
                              </span>
                            )}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-4">
                        <p className="text-sm text-muted-foreground mb-2">{event.description}</p>
                        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-3">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            {event.time}
                          </div>
                          {event.location && (
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-4 w-4" />
                              {event.location}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm">View Details</Button>
                          {event.type === "Online" && (
                            <Button size="sm" className="bg-primary text-primary-foreground">Join Meeting</Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
