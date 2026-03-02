'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  HiOutlinePlusCircle,
  HiOutlineCalendar,
  HiOutlineClipboardCheck,
  HiOutlineArrowRight,
  HiOutlineLightningBolt,
} from 'react-icons/hi'

interface Subtask {
  id: string
  title: string
  status: string
}

interface Task {
  id: string
  title: string
  description: string
  subtasks: Subtask[]
  priority: string
  status: string
  estimated_effort: string
  deadline: string
  dependencies: string[]
}

interface Project {
  id: string
  name: string
  description: string
  tasks: Task[]
  created_at: string
  last_check_in?: string
}

interface DashboardProps {
  projects: Project[]
  onNavigate: (view: string) => void
  onSelectProject: (id: string) => void
}

function getProjectProgress(project: Project): number {
  const tasks = Array.isArray(project?.tasks) ? project.tasks : []
  if (tasks.length === 0) return 0
  const done = tasks.filter((t) => t?.status === 'done').length
  return Math.round((done / tasks.length) * 100)
}

function getUpcomingDeadlines(projects: Project[]): { task: Task; projectName: string }[] {
  const items: { task: Task; projectName: string }[] = []
  for (const project of projects) {
    const tasks = Array.isArray(project?.tasks) ? project.tasks : []
    for (const task of tasks) {
      if (task?.deadline && task?.status !== 'done') {
        items.push({ task, projectName: project?.name ?? 'Untitled' })
      }
    }
  }
  return items.sort((a, b) => {
    const da = a.task?.deadline ?? ''
    const db = b.task?.deadline ?? ''
    return da.localeCompare(db)
  }).slice(0, 5)
}

function priorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return 'bg-red-100 text-red-700 border-red-200'
  if (p === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
  return 'bg-green-100 text-green-700 border-green-200'
}

export default function DashboardSection({ projects, onNavigate, onSelectProject }: DashboardProps) {
  const upcomingDeadlines = getUpcomingDeadlines(projects)

  if (projects.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-5">
            <HiOutlineClipboardCheck className="w-8 h-8 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">No projects yet</h2>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Create your first project and let AI break down your goals into actionable tasks with priorities, deadlines, and subtasks.</p>
          <Button onClick={() => onNavigate('new-project')} className="gap-2">
            <HiOutlinePlusCircle className="w-4 h-4" /> New Project
          </Button>
        </div>
      </div>
    )
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-foreground tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{projects.length} active project{projects.length !== 1 ? 's' : ''}</p>
          </div>
          <Button onClick={() => onNavigate('new-project')} className="gap-2">
            <HiOutlinePlusCircle className="w-4 h-4" /> New Project
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Projects column */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Projects</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((project) => {
                const progress = getProjectProgress(project)
                const tasks = Array.isArray(project?.tasks) ? project.tasks : []
                const doneCount = tasks.filter((t) => t?.status === 'done').length
                const nextDeadline = tasks.filter((t) => t?.deadline && t?.status !== 'done').sort((a, b) => (a?.deadline ?? '').localeCompare(b?.deadline ?? ''))[0]
                return (
                  <button
                    key={project.id}
                    onClick={() => onSelectProject(project.id)}
                    className="text-left p-5 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
                  >
                    <h4 className="font-semibold text-foreground text-sm mb-1 truncate">{project?.name ?? 'Untitled'}</h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project?.description ?? ''}</p>
                    <Progress value={progress} className="h-1.5 mb-2" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{doneCount}/{tasks.length} tasks</span>
                      <span>{progress}%</span>
                    </div>
                    {nextDeadline?.deadline && (
                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <HiOutlineCalendar className="w-3 h-3" />
                        <span>Next: {nextDeadline.deadline}</span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-5">
            {/* Check-in summary card */}
            <div className="p-5 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md">
              <div className="flex items-center gap-2 mb-3">
                <HiOutlineLightningBolt className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Daily Check-In</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">Review your tasks and update progress with AI assistance.</p>
              <Button size="sm" variant="outline" onClick={() => onNavigate('check-in')} className="w-full gap-2 text-xs">
                Start Check-In <HiOutlineArrowRight className="w-3 h-3" />
              </Button>
            </div>

            {/* Upcoming deadlines */}
            <div className="p-5 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <HiOutlineCalendar className="w-4 h-4 text-primary" />
                Upcoming Deadlines
              </h3>
              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming deadlines.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingDeadlines.map((item, i) => (
                    <div key={`dl-${i}`} className="flex items-start gap-2">
                      <Badge variant="outline" className={`text-[10px] flex-shrink-0 mt-0.5 ${priorityColor(item.task?.priority ?? '')}`}>
                        {item.task?.priority ?? 'low'}
                      </Badge>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{item.task?.title ?? ''}</p>
                        <p className="text-[10px] text-muted-foreground">{item.projectName} &middot; {item.task?.deadline ?? ''}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  )
}
