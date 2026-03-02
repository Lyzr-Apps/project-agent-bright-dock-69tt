'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  HiOutlineViewGrid,
  HiOutlinePlusCircle,
  HiOutlineChatAlt2,
  HiOutlineClock,
  HiOutlineClipboardList,
} from 'react-icons/hi'

export type ViewType = 'dashboard' | 'new-project' | 'project-board' | 'check-in' | 'schedule'

interface SidebarProps {
  currentView: ViewType
  onNavigate: (view: ViewType) => void
  projectCount: number
  useSample: boolean
  onSampleToggle: (val: boolean) => void
  activeAgentId: string | null
}

const NAV_ITEMS: { id: ViewType; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <HiOutlineViewGrid className="w-5 h-5" /> },
  { id: 'new-project', label: 'New Project', icon: <HiOutlinePlusCircle className="w-5 h-5" /> },
  { id: 'check-in', label: 'Daily Check-In', icon: <HiOutlineChatAlt2 className="w-5 h-5" /> },
  { id: 'schedule', label: 'Schedule', icon: <HiOutlineClock className="w-5 h-5" /> },
]

const AGENTS = [
  { id: '69a527dab9d55abdea083ac3', name: 'Goal Decomposition', role: 'Planning' },
  { id: '69a527da728df8a31a85e1c3', name: 'Daily Check-In', role: 'Progress' },
]

export default function Sidebar({
  currentView,
  onNavigate,
  projectCount,
  useSample,
  onSampleToggle,
  activeAgentId,
}: SidebarProps) {
  return (
    <div className="w-64 h-screen flex flex-col border-r border-border bg-white/75 backdrop-blur-2xl">
      <div className="p-5 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <HiOutlineClipboardList className="w-5 h-5 text-primary-foreground" />
        </div>
        <span className="font-semibold text-lg tracking-tight text-foreground">TaskFlow</span>
      </div>

      <Separator />

      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <Button
              key={item.id}
              variant={currentView === item.id ? 'secondary' : 'ghost'}
              className={`w-full justify-start gap-3 text-sm font-medium h-10 ${currentView === item.id ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.icon}
              {item.label}
              {item.id === 'dashboard' && projectCount > 0 && (
                <Badge variant="secondary" className="ml-auto text-xs">{projectCount}</Badge>
              )}
            </Button>
          ))}
        </nav>

        <Separator className="my-5" />

        <div className="px-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">AI Agents</p>
          <div className="space-y-2">
            {AGENTS.map((agent) => (
              <div key={agent.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
                  <p className="text-[10px] text-muted-foreground">{agent.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>

      <Separator />

      <div className="p-4">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground">Sample Data</label>
          <Switch checked={useSample} onCheckedChange={onSampleToggle} />
        </div>
      </div>
    </div>
  )
}
