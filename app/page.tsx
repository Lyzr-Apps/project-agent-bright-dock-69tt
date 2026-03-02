'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import Sidebar from './sections/Sidebar'
import type { ViewType } from './sections/Sidebar'
import DashboardSection from './sections/DashboardSection'
import NewProjectSection from './sections/NewProjectSection'
import CheckInSection from './sections/CheckInSection'
import ScheduleSection from './sections/ScheduleSection'

// --- Agent IDs ---
const GOAL_AGENT_ID = '69a527dab9d55abdea083ac3'
const CHECKIN_AGENT_ID = '69a527da728df8a31a85e1c3'

// --- Interfaces ---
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

interface TaskUpdate {
  task_id: string
  title: string
  previous_status: string
  new_status: string
  notes: string
  is_at_risk: boolean
  suggested_deadline_change: string
}

interface CheckInResponse {
  check_in_summary: string
  task_updates: TaskUpdate[]
  overall_progress_note: string
  recommendations: string[]
}

interface ChatMessage {
  role: 'user' | 'agent'
  content: string
  response?: CheckInResponse
}

// --- Theme ---
const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '222 47% 11%',
  '--card': '0 0% 98%',
  '--card-foreground': '222 47% 11%',
  '--primary': '222 47% 11%',
  '--primary-foreground': '210 40% 98%',
  '--secondary': '210 40% 96%',
  '--secondary-foreground': '222 47% 11%',
  '--accent': '210 40% 92%',
  '--accent-foreground': '222 47% 11%',
  '--muted': '210 40% 94%',
  '--muted-foreground': '215 16% 47%',
  '--border': '214 32% 91%',
  '--input': '214 32% 85%',
  '--ring': '222 47% 11%',
  '--radius': '0.875rem',
} as React.CSSProperties

// --- Sample Data ---
const SAMPLE_PROJECTS: Project[] = [
  {
    id: 'sample-1',
    name: 'Analytics Dashboard',
    description: 'Build a real-time analytics dashboard with charts, filters, and export functionality.',
    created_at: '2026-02-28T10:00:00Z',
    tasks: [
      { id: 't1', title: 'Design wireframes', description: 'Create UI mockups for all screens', subtasks: [{ id: 's1', title: 'Dashboard layout', status: 'done' }, { id: 's2', title: 'Chart components', status: 'in-progress' }], priority: 'high', status: 'in-progress', estimated_effort: '3 days', deadline: '2026-03-05', dependencies: [] },
      { id: 't2', title: 'Set up backend API', description: 'Build REST endpoints for data queries', subtasks: [{ id: 's3', title: 'Auth middleware', status: 'todo' }], priority: 'high', status: 'todo', estimated_effort: '5 days', deadline: '2026-03-10', dependencies: ['t1'] },
      { id: 't3', title: 'Implement charts', description: 'Add interactive chart components using D3', subtasks: [], priority: 'medium', status: 'todo', estimated_effort: '4 days', deadline: '2026-03-14', dependencies: ['t2'] },
      { id: 't4', title: 'User testing', description: 'Conduct usability tests with 5 participants', subtasks: [], priority: 'low', status: 'done', estimated_effort: '2 days', deadline: '2026-03-18', dependencies: ['t3'] },
    ],
  },
  {
    id: 'sample-2',
    name: 'Mobile App Launch',
    description: 'Prepare and launch the mobile application on both iOS and Android platforms.',
    created_at: '2026-02-25T09:00:00Z',
    tasks: [
      { id: 't5', title: 'QA Testing', description: 'Run automated and manual test suites', subtasks: [], priority: 'high', status: 'in-progress', estimated_effort: '3 days', deadline: '2026-03-04', dependencies: [] },
      { id: 't6', title: 'App Store submission', description: 'Prepare and submit to App Store and Play Store', subtasks: [{ id: 's4', title: 'Screenshots', status: 'done' }, { id: 's5', title: 'Description copy', status: 'done' }], priority: 'high', status: 'todo', estimated_effort: '2 days', deadline: '2026-03-07', dependencies: ['t5'] },
      { id: 't7', title: 'Marketing materials', description: 'Create launch blog post and social media assets', subtasks: [], priority: 'medium', status: 'done', estimated_effort: '2 days', deadline: '2026-03-03', dependencies: [] },
    ],
  },
]

// --- LocalStorage ---
const STORAGE_KEY = 'taskflow_projects'

function loadProjects(): Project[] {
  if (typeof window === 'undefined') return []
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored)
      return Array.isArray(parsed) ? parsed : []
    }
  } catch { /* ignore */ }
  return []
}

function saveProjects(projects: Project[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
  } catch { /* ignore */ }
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Page ---
export default function Page() {
  const [currentView, setCurrentView] = useState<ViewType>('dashboard')
  const [projects, setProjects] = useState<Project[]>([])
  const [useSample, setUseSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // New project state
  const [goalLoading, setGoalLoading] = useState(false)
  const [generatedTasks, setGeneratedTasks] = useState<Task[] | null>(null)
  const [generatedName, setGeneratedName] = useState<string | null>(null)
  const [generatedDesc, setGeneratedDesc] = useState<string | null>(null)

  // Check-in state
  const [checkInLoading, setCheckInLoading] = useState(false)
  const [checkInMessages, setCheckInMessages] = useState<ChatMessage[]>([])

  // Selected project for board view
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  // Load projects from localStorage on mount
  useEffect(() => {
    setProjects(loadProjects())
  }, [])

  // Persist projects
  useEffect(() => {
    if (projects.length > 0) saveProjects(projects)
  }, [projects])

  const displayProjects = useSample ? SAMPLE_PROJECTS : projects

  const handleNavigate = useCallback((view: string) => {
    setCurrentView(view as ViewType)
  }, [])

  const handleSelectProject = useCallback((id: string) => {
    setSelectedProjectId(id)
    setCurrentView('project-board')
  }, [])

  const handleGoalSubmit = useCallback(async (goal: string, deadline: string, priority: string) => {
    setGoalLoading(true)
    setGeneratedTasks(null)
    setGeneratedName(null)
    setGeneratedDesc(null)
    setActiveAgentId(GOAL_AGENT_ID)

    const message = `Break down this project goal into tasks: ${goal}${deadline ? `. Target completion: ${deadline}` : ''}. Priority: ${priority}.`

    try {
      const result = await callAIAgent(message, GOAL_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result
        setGeneratedName((data?.project_name as string) ?? 'Untitled Project')
        setGeneratedDesc((data?.project_description as string) ?? '')
        const rawTasks = Array.isArray(data?.tasks) ? data.tasks : []
        setGeneratedTasks(rawTasks.map((t: Record<string, unknown>, idx: number) => ({
          id: (t?.id as string) ?? `task-${idx}`,
          title: (t?.title as string) ?? 'Untitled',
          description: (t?.description as string) ?? '',
          subtasks: Array.isArray(t?.subtasks) ? (t.subtasks as Record<string, unknown>[]).map((st, si) => ({ id: (st?.id as string) ?? `st-${si}`, title: (st?.title as string) ?? '', status: (st?.status as string) ?? 'todo' })) : [],
          priority: (t?.priority as string) ?? priority,
          status: (t?.status as string) ?? 'todo',
          estimated_effort: (t?.estimated_effort as string) ?? '',
          deadline: (t?.deadline as string) ?? deadline,
          dependencies: Array.isArray(t?.dependencies) ? (t.dependencies as string[]) : [],
        })))
      }
    } catch { /* handled */ }

    setActiveAgentId(null)
    setGoalLoading(false)
  }, [])

  const handleSaveProject = useCallback(() => {
    if (!generatedTasks) return
    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: generatedName ?? 'Untitled Project',
      description: generatedDesc ?? '',
      tasks: generatedTasks,
      created_at: new Date().toISOString(),
    }
    setProjects((prev) => [...prev, newProject])
    setGeneratedTasks(null)
    setGeneratedName(null)
    setGeneratedDesc(null)
    setCurrentView('dashboard')
  }, [generatedTasks, generatedName, generatedDesc])

  const handleCheckInMessage = useCallback(async (message: string) => {
    setCheckInMessages((prev) => [...prev, { role: 'user', content: message }])
    setCheckInLoading(true)
    setActiveAgentId(CHECKIN_AGENT_ID)

    try {
      const result = await callAIAgent(message, CHECKIN_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result
        const response: CheckInResponse = {
          check_in_summary: (data?.check_in_summary as string) ?? '',
          task_updates: Array.isArray(data?.task_updates) ? (data.task_updates as Record<string, unknown>[]).map((tu) => ({ task_id: (tu?.task_id as string) ?? '', title: (tu?.title as string) ?? '', previous_status: (tu?.previous_status as string) ?? '', new_status: (tu?.new_status as string) ?? '', notes: (tu?.notes as string) ?? '', is_at_risk: (tu?.is_at_risk as boolean) ?? false, suggested_deadline_change: (tu?.suggested_deadline_change as string) ?? '' })) : [],
          overall_progress_note: (data?.overall_progress_note as string) ?? '',
          recommendations: Array.isArray(data?.recommendations) ? (data.recommendations as string[]) : [],
        }
        setCheckInMessages((prev) => [...prev, { role: 'agent', content: response.check_in_summary, response }])
      } else {
        setCheckInMessages((prev) => [...prev, { role: 'agent', content: result?.error ?? 'Failed to get response. Please try again.' }])
      }
    } catch {
      setCheckInMessages((prev) => [...prev, { role: 'agent', content: 'Network error. Please try again.' }])
    }

    setActiveAgentId(null)
    setCheckInLoading(false)
  }, [])

  const handleTaskStatusChange = useCallback((projectId: string, taskId: string, newStatus: string) => {
    setProjects((prev) => prev.map((p) => p.id === projectId ? { ...p, tasks: Array.isArray(p?.tasks) ? p.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)) : [] } : p))
  }, [])

  const selectedProject = displayProjects.find((p) => p.id === selectedProjectId)

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100 text-foreground font-sans flex">
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          projectCount={displayProjects.length}
          useSample={useSample}
          onSampleToggle={setUseSample}
          activeAgentId={activeAgentId}
        />
        <main className="flex-1 flex flex-col overflow-hidden">
          {currentView === 'dashboard' && (
            <DashboardSection projects={displayProjects} onNavigate={handleNavigate} onSelectProject={handleSelectProject} />
          )}
          {currentView === 'new-project' && (
            <NewProjectSection loading={goalLoading} onSubmit={handleGoalSubmit} onBack={() => setCurrentView('dashboard')} generatedTasks={generatedTasks} generatedName={generatedName} generatedDescription={generatedDesc} onSaveProject={handleSaveProject} />
          )}
          {currentView === 'project-board' && (
            <ProjectBoardView project={selectedProject ?? null} onBack={() => setCurrentView('dashboard')} onStatusChange={handleTaskStatusChange} useSample={useSample} />
          )}
          {currentView === 'check-in' && (
            <CheckInSection projects={displayProjects} loading={checkInLoading} onSendMessage={handleCheckInMessage} messages={checkInMessages} onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'schedule' && (
            <ScheduleSection onBack={() => setCurrentView('dashboard')} />
          )}
        </main>
      </div>
    </ErrorBoundary>
  )
}

// --- Project Board View ---
function ProjectBoardView({ project, onBack, onStatusChange, useSample }: { project: Project | null; onBack: () => void; onStatusChange: (projectId: string, taskId: string, newStatus: string) => void; useSample: boolean }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-3">Project not found.</p>
          <button onClick={onBack} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Go Back</button>
        </div>
      </div>
    )
  }

  const tasks = Array.isArray(project?.tasks) ? project.tasks : []
  const doneCount = tasks.filter((t) => t?.status === 'done').length
  const progress = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0
  const statusCycle = ['todo', 'in-progress', 'done']
  const statusLabels: Record<string, string> = { todo: 'To Do', 'in-progress': 'In Progress', done: 'Done' }
  const statusColors: Record<string, string> = { todo: 'bg-gray-100 text-gray-700', 'in-progress': 'bg-blue-100 text-blue-700', done: 'bg-green-100 text-green-700' }
  const prioColors: Record<string, string> = { high: 'bg-red-100 text-red-700', medium: 'bg-amber-100 text-amber-700', low: 'bg-green-100 text-green-700' }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-6 py-4 border-b border-border/50 bg-white/60 backdrop-blur-md">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack} className="text-muted-foreground hover:text-foreground text-sm">&larr; Back</button>
          <h1 className="text-lg font-semibold text-foreground truncate">{project?.name ?? 'Untitled'}</h1>
        </div>
        <p className="text-xs text-muted-foreground mb-3">{project?.description ?? ''}</p>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-xs font-medium text-foreground">{progress}%</span>
          <span className="text-xs text-muted-foreground">{doneCount}/{tasks.length} tasks</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4">
        <div className="max-w-3xl mx-auto space-y-3">
          {tasks.map((task) => {
            const subtasks = Array.isArray(task?.subtasks) ? task.subtasks : []
            const isExpanded = expanded[task.id] ?? false
            const currentStatus = task?.status ?? 'todo'
            const nextStatus = statusCycle[(statusCycle.indexOf(currentStatus) + 1) % statusCycle.length]

            return (
              <div key={task.id} className="rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      {!useSample ? (
                        <button onClick={() => onStatusChange(project.id, task.id, nextStatus)} className={`mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${statusColors[currentStatus] ?? 'bg-gray-100 text-gray-700'}`} title={`Click to change to ${statusLabels[nextStatus] ?? nextStatus}`}>
                          {statusLabels[currentStatus] ?? currentStatus}
                        </button>
                      ) : (
                        <span className={`mt-0.5 px-2 py-0.5 rounded-md text-[10px] font-medium ${statusColors[currentStatus] ?? 'bg-gray-100 text-gray-700'}`}>
                          {statusLabels[currentStatus] ?? currentStatus}
                        </span>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-foreground">{task?.title ?? ''}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{task?.description ?? ''}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium flex-shrink-0 ${prioColors[(task?.priority ?? '').toLowerCase()] ?? 'bg-gray-100 text-gray-700'}`}>
                      {task?.priority ?? 'medium'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-2 text-[10px] text-muted-foreground">
                    {task?.deadline && <span>Deadline: {task.deadline}</span>}
                    {task?.estimated_effort && <span>Effort: {task.estimated_effort}</span>}
                    {subtasks.length > 0 && (
                      <button onClick={() => setExpanded((prev) => ({ ...prev, [task.id]: !prev[task.id] }))} className="text-primary hover:underline">
                        {isExpanded ? 'Hide' : 'Show'} {subtasks.length} subtask{subtasks.length !== 1 ? 's' : ''}
                      </button>
                    )}
                  </div>
                </div>
                {isExpanded && subtasks.length > 0 && (
                  <div className="border-t border-border/50 bg-background/30 px-4 py-2 space-y-1.5">
                    {subtasks.map((st, si) => (
                      <div key={st?.id ?? si} className="flex items-center gap-2 text-xs">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${(st?.status ?? '').toLowerCase() === 'done' ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
                        <span className={`${(st?.status ?? '').toLowerCase() === 'done' ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{st?.title ?? ''}</span>
                        <span className="text-[10px] text-muted-foreground ml-auto">{st?.status ?? 'todo'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
