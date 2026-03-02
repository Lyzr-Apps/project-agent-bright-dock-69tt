'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  HiOutlineArrowLeft,
  HiOutlineChatAlt2,
  HiOutlineExclamation,
  HiOutlineCheckCircle,
  HiOutlineLightBulb,
  HiOutlineArrowRight,
} from 'react-icons/hi'

interface Project {
  id: string
  name: string
  description: string
  tasks: { id: string; title: string; status: string; deadline: string; priority: string }[]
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

interface CheckInProps {
  projects: Project[]
  loading: boolean
  onSendMessage: (message: string) => void
  messages: ChatMessage[]
  onBack: () => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

function statusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'done' || s === 'completed') return 'bg-green-100 text-green-700'
  if (s === 'in-progress' || s === 'in progress') return 'bg-blue-100 text-blue-700'
  if (s === 'blocked') return 'bg-red-100 text-red-700'
  return 'bg-gray-100 text-gray-700'
}

export default function CheckInSection({ projects, loading, onSendMessage, messages, onBack }: CheckInProps) {
  const [input, setInput] = useState('')
  const quickReplies = ['Completed', 'In Progress', 'Blocked', 'Not Started']

  const handleSend = (text: string) => {
    if (!text.trim()) return
    onSendMessage(text.trim())
    setInput('')
  }

  const projectSummary = projects.map((p) => {
    const tasks = Array.isArray(p?.tasks) ? p.tasks : []
    return `${p?.name ?? 'Untitled'}: ${tasks.map((t) => `${t?.title ?? ''} (${t?.status ?? 'todo'})`).join(', ')}`
  }).join('; ')

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border/50 bg-white/60 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground hover:text-foreground">
            <HiOutlineArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <HiOutlineChatAlt2 className="w-5 h-5 text-primary" />
            <h1 className="text-lg font-semibold text-foreground">Daily Check-In</h1>
          </div>
        </div>
        {projects.length > 0 && (
          <p className="text-xs text-muted-foreground mt-1 ml-10">{projects.length} project{projects.length !== 1 ? 's' : ''} to review</p>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-6 py-4">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.length === 0 && !loading && (
            <div className="text-center py-12">
              <div className="w-12 h-12 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4">
                <HiOutlineChatAlt2 className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1">Ready for your daily check-in</h3>
              <p className="text-xs text-muted-foreground mb-4">Share your progress and the AI will review your tasks.</p>
              {projects.length > 0 && (
                <Button
                  size="sm"
                  onClick={() => handleSend(`Here is my current project status for check-in: ${projectSummary}. Please review and provide updates.`)}
                  className="gap-2"
                >
                  <HiOutlineLightBulb className="w-4 h-4" /> Start Check-In
                </Button>
              )}
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-4 ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-white/60 backdrop-blur-md border border-white/20 shadow-sm text-foreground'}`}>
                {msg.role === 'user' ? (
                  <p className="text-sm">{msg.content}</p>
                ) : msg.response ? (
                  <div className="space-y-4">
                    {/* Check-in summary */}
                    {msg.response.check_in_summary && (
                      <div>{renderMarkdown(msg.response.check_in_summary)}</div>
                    )}

                    {/* Task updates */}
                    {Array.isArray(msg.response.task_updates) && msg.response.task_updates.length > 0 && (
                      <div>
                        <Separator className="my-2" />
                        <p className="text-xs font-semibold text-foreground mb-2">Task Updates</p>
                        <div className="space-y-2">
                          {msg.response.task_updates.map((tu, ti) => (
                            <div key={ti} className="p-3 rounded-xl bg-background/50 border border-border/50">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <p className="text-xs font-medium text-foreground">{tu?.title ?? ''}</p>
                                {tu?.is_at_risk && (
                                  <Badge variant="destructive" className="text-[10px] gap-1 flex-shrink-0">
                                    <HiOutlineExclamation className="w-3 h-3" /> At Risk
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-muted-foreground mb-1">
                                <Badge variant="outline" className={`text-[10px] ${statusColor(tu?.previous_status ?? '')}`}>{tu?.previous_status ?? ''}</Badge>
                                <HiOutlineArrowRight className="w-3 h-3" />
                                <Badge variant="outline" className={`text-[10px] ${statusColor(tu?.new_status ?? '')}`}>{tu?.new_status ?? ''}</Badge>
                              </div>
                              {tu?.notes && <p className="text-[11px] text-muted-foreground">{tu.notes}</p>}
                              {tu?.suggested_deadline_change && (
                                <p className="text-[10px] text-amber-600 mt-1">Suggested: {tu.suggested_deadline_change}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Overall progress note */}
                    {msg.response.overall_progress_note && (
                      <div className="p-3 rounded-xl bg-green-50 border border-green-100">
                        <div className="flex items-center gap-1 mb-1">
                          <HiOutlineCheckCircle className="w-3.5 h-3.5 text-green-600" />
                          <p className="text-xs font-semibold text-green-700">Progress</p>
                        </div>
                        <p className="text-xs text-green-700">{msg.response.overall_progress_note}</p>
                      </div>
                    )}

                    {/* Recommendations */}
                    {Array.isArray(msg.response.recommendations) && msg.response.recommendations.length > 0 && (
                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                        <div className="flex items-center gap-1 mb-1">
                          <HiOutlineLightBulb className="w-3.5 h-3.5 text-blue-600" />
                          <p className="text-xs font-semibold text-blue-700">Recommendations</p>
                        </div>
                        <ul className="space-y-1">
                          {msg.response.recommendations.map((rec, ri) => (
                            <li key={ri} className="text-xs text-blue-700 flex items-start gap-1.5">
                              <span className="text-blue-400 mt-0.5">&#8226;</span>
                              <span>{rec ?? ''}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>{renderMarkdown(msg.content)}</div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl p-4 bg-white/60 backdrop-blur-md border border-white/20 shadow-sm">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className="px-6 py-4 border-t border-border/50 bg-white/60 backdrop-blur-md">
        <div className="max-w-2xl mx-auto">
          <div className="flex flex-wrap gap-2 mb-3">
            {quickReplies.map((qr) => (
              <Button key={qr} variant="outline" size="sm" className="text-xs h-7" onClick={() => handleSend(qr)} disabled={loading}>
                {qr}
              </Button>
            ))}
          </div>
          <div className="flex gap-2">
            <Textarea
              placeholder="Share your progress update..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={2}
              className="resize-none text-sm flex-1"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(input) } }}
            />
            <Button onClick={() => handleSend(input)} disabled={loading || !input.trim()} className="self-end">
              <HiOutlineArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
