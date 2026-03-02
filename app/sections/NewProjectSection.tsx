'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  HiOutlineLightningBolt,
  HiOutlineCalendar,
  HiOutlineCheck,
  HiOutlineArrowLeft,
} from 'react-icons/hi'

interface NewProjectProps {
  loading: boolean
  onSubmit: (goal: string, deadline: string, priority: string) => void
  onBack: () => void
  generatedTasks: GeneratedTask[] | null
  generatedName: string | null
  generatedDescription: string | null
  onSaveProject: () => void
}

interface GeneratedTask {
  id: string
  title: string
  description: string
  subtasks: { id: string; title: string; status: string }[]
  priority: string
  status: string
  estimated_effort: string
  deadline: string
  dependencies: string[]
}

function priorityColor(priority: string): string {
  const p = (priority ?? '').toLowerCase()
  if (p === 'high') return 'bg-red-100 text-red-700 border-red-200'
  if (p === 'medium') return 'bg-amber-100 text-amber-700 border-amber-200'
  return 'bg-green-100 text-green-700 border-green-200'
}

export default function NewProjectSection({
  loading,
  onSubmit,
  onBack,
  generatedTasks,
  generatedName,
  generatedDescription,
  onSaveProject,
}: NewProjectProps) {
  const [goal, setGoal] = useState('')
  const [deadline, setDeadline] = useState('')
  const [priority, setPriority] = useState('medium')

  const handleSubmit = () => {
    if (!goal.trim()) return
    onSubmit(goal, deadline, priority)
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-6 max-w-3xl mx-auto">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1 mb-4 text-muted-foreground hover:text-foreground">
          <HiOutlineArrowLeft className="w-4 h-4" /> Back
        </Button>

        <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">New Project</h1>
        <p className="text-sm text-muted-foreground mb-6">Describe your project goal and AI will create a structured task breakdown.</p>

        <div className="p-6 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md space-y-5">
          <div className="space-y-2">
            <Label htmlFor="goal" className="text-sm font-medium">Project Goal *</Label>
            <Textarea
              id="goal"
              placeholder="Describe your project goal in detail... e.g., Build a customer-facing analytics dashboard with real-time data visualization"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={5}
              className="resize-none text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="deadline" className="text-sm font-medium">Target Completion</Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium">Priority Level</Label>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={loading || !goal.trim()}
            className="w-full gap-2"
          >
            {loading ? (
              <><span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /> Generating Task Plan...</>
            ) : (
              <><HiOutlineLightningBolt className="w-4 h-4" /> Break Down Goal</>
            )}
          </Button>
        </div>

        {/* Loading skeleton */}
        {loading && !generatedTasks && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm">
                <Skeleton className="h-4 w-2/3 mb-3" />
                <Skeleton className="h-3 w-full mb-2" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            ))}
          </div>
        )}

        {/* Generated task plan */}
        {Array.isArray(generatedTasks) && generatedTasks.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{generatedName ?? 'Generated Plan'}</h2>
                {generatedDescription && (
                  <p className="text-xs text-muted-foreground mt-0.5">{generatedDescription}</p>
                )}
              </div>
              <Button onClick={onSaveProject} className="gap-2">
                <HiOutlineCheck className="w-4 h-4" /> Save Project
              </Button>
            </div>

            <div className="space-y-3">
              {generatedTasks.map((task, idx) => {
                const subtasks = Array.isArray(task?.subtasks) ? task.subtasks : []
                const deps = Array.isArray(task?.dependencies) ? task.dependencies : []
                return (
                  <div key={task?.id ?? idx} className="p-4 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h3 className="text-sm font-semibold text-foreground">{task?.title ?? 'Untitled'}</h3>
                      <Badge variant="outline" className={`text-[10px] flex-shrink-0 ${priorityColor(task?.priority ?? '')}`}>
                        {task?.priority ?? 'medium'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{task?.description ?? ''}</p>

                    <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground mb-3">
                      {task?.estimated_effort && (
                        <span className="flex items-center gap-1">Effort: {task.estimated_effort}</span>
                      )}
                      {task?.deadline && (
                        <span className="flex items-center gap-1"><HiOutlineCalendar className="w-3 h-3" /> {task.deadline}</span>
                      )}
                      {task?.status && (
                        <Badge variant="secondary" className="text-[10px]">{task.status}</Badge>
                      )}
                    </div>

                    {subtasks.length > 0 && (
                      <div className="border-t border-border/50 pt-2 mt-2 space-y-1">
                        {subtasks.map((st, si) => (
                          <div key={st?.id ?? si} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30 flex-shrink-0" />
                            <span>{st?.title ?? ''}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {deps.length > 0 && deps[0] !== '' && (
                      <div className="mt-2 text-[10px] text-muted-foreground">
                        Depends on: {deps.join(', ')}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  )
}
