'use client'

import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  listSchedules,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  triggerScheduleNow,
  cronToHuman,
} from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import {
  HiOutlineArrowLeft,
  HiOutlineClock,
  HiOutlinePlay,
  HiOutlinePause,
  HiOutlineRefresh,
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineLightningBolt,
} from 'react-icons/hi'

const SCHEDULE_ID_INIT = '69a527e125d4d77f732fef1e'

interface ScheduleSectionProps {
  onBack: () => void
}

export default function ScheduleSection({ onBack }: ScheduleSectionProps) {
  const [scheduleId, setScheduleId] = useState(SCHEDULE_ID_INIT)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loadingSchedule, setLoadingSchedule] = useState(true)
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [toggling, setToggling] = useState(false)
  const [triggering, setTriggering] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadSchedules = async () => {
    setLoadingSchedule(true)
    setErrorMsg(null)
    const result = await listSchedules()
    if (result.success) {
      const found = result.schedules.find((s) => s.id === scheduleId)
      setSchedule(found ?? null)
    } else {
      setErrorMsg(result.error ?? 'Failed to load schedule')
    }
    setLoadingSchedule(false)
  }

  const loadLogs = async () => {
    setLoadingLogs(true)
    const result = await getScheduleLogs(scheduleId, { limit: 10 })
    if (result.success) {
      setLogs(result.executions)
    }
    setLoadingLogs(false)
  }

  useEffect(() => {
    loadSchedules()
    loadLogs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleId])

  const handleToggle = async () => {
    if (!schedule) return
    setToggling(true)
    setStatusMsg(null)
    setErrorMsg(null)
    const result = schedule.is_active
      ? await pauseSchedule(scheduleId)
      : await resumeSchedule(scheduleId)
    if (result.success) {
      setStatusMsg(schedule.is_active ? 'Schedule paused' : 'Schedule activated')
    } else {
      setErrorMsg(result.error ?? 'Failed to toggle schedule')
    }
    await loadSchedules()
    setToggling(false)
  }

  const handleTrigger = async () => {
    setTriggering(true)
    setStatusMsg(null)
    setErrorMsg(null)
    const result = await triggerScheduleNow(scheduleId)
    if (result.success) {
      setStatusMsg('Check-in triggered! Results will appear shortly.')
    } else {
      setErrorMsg(result.error ?? 'Failed to trigger')
    }
    setTriggering(false)
    setTimeout(() => loadLogs(), 3000)
  }

  return (
    <ScrollArea className="flex-1">
      <div className="p-6 max-w-3xl mx-auto">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1 mb-4 text-muted-foreground hover:text-foreground">
          <HiOutlineArrowLeft className="w-4 h-4" /> Back
        </Button>

        <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Schedule Management</h1>
        <p className="text-sm text-muted-foreground mb-6">Manage your automated daily check-in schedule.</p>

        {/* Status messages */}
        {statusMsg && (
          <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-sm text-green-700 flex items-center gap-2">
            <HiOutlineCheckCircle className="w-4 h-4 flex-shrink-0" /> {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
            <HiOutlineXCircle className="w-4 h-4 flex-shrink-0" /> {errorMsg}
          </div>
        )}

        {/* Schedule card */}
        {loadingSchedule ? (
          <div className="p-6 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : schedule ? (
          <div className="p-6 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${schedule.is_active ? 'bg-green-100' : 'bg-muted'}`}>
                  <HiOutlineClock className={`w-5 h-5 ${schedule.is_active ? 'text-green-600' : 'text-muted-foreground'}`} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Daily Check-In Agent</h3>
                  <p className="text-xs text-muted-foreground">{schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'No schedule'}</p>
                </div>
              </div>
              <Badge variant={schedule.is_active ? 'default' : 'secondary'} className="text-xs">
                {schedule.is_active ? 'Active' : 'Paused'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-xs">
              <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                <p className="text-muted-foreground mb-0.5">Timezone</p>
                <p className="font-medium text-foreground">{schedule?.timezone ?? 'UTC'}</p>
              </div>
              <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                <p className="text-muted-foreground mb-0.5">Next Run</p>
                <p className="font-medium text-foreground">{schedule?.next_run_time ? new Date(schedule.next_run_time).toLocaleString() : 'N/A'}</p>
              </div>
              <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                <p className="text-muted-foreground mb-0.5">Last Run</p>
                <p className="font-medium text-foreground">{schedule?.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Never'}</p>
              </div>
              <div className="p-3 rounded-xl bg-background/50 border border-border/50">
                <p className="text-muted-foreground mb-0.5">Last Result</p>
                <p className="font-medium text-foreground">{schedule?.last_run_success === true ? 'Success' : schedule?.last_run_success === false ? 'Failed' : 'N/A'}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant={schedule.is_active ? 'outline' : 'default'}
                size="sm"
                onClick={handleToggle}
                disabled={toggling}
                className="flex-1 gap-2"
              >
                {toggling ? (
                  <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : schedule.is_active ? (
                  <HiOutlinePause className="w-4 h-4" />
                ) : (
                  <HiOutlinePlay className="w-4 h-4" />
                )}
                {schedule.is_active ? 'Pause Schedule' : 'Activate Schedule'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleTrigger}
                disabled={triggering}
                className="gap-2"
              >
                {triggering ? (
                  <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : (
                  <HiOutlineLightningBolt className="w-4 h-4" />
                )}
                Run Now
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { loadSchedules(); loadLogs() }}
                className="gap-1"
              >
                <HiOutlineRefresh className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-md text-center">
            <p className="text-sm text-muted-foreground">Schedule not found. It may not have been created yet.</p>
          </div>
        )}

        {/* Execution history */}
        <Separator className="my-6" />
        <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <HiOutlineRefresh className="w-4 h-4" /> Run History
        </h2>

        {loadingLogs ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-3 rounded-xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm">
                <Skeleton className="h-4 w-1/4 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm text-center">
            <p className="text-sm text-muted-foreground">No execution history yet. The schedule will create logs once it runs.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div key={log.id} className="p-3 rounded-xl bg-white/60 backdrop-blur-md border border-white/20 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {log.success ? (
                    <HiOutlineCheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  ) : (
                    <HiOutlineXCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  )}
                  <div>
                    <p className="text-xs font-medium text-foreground">{log?.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}</p>
                    <p className="text-[10px] text-muted-foreground">Attempt {log?.attempt ?? 1}/{log?.max_attempts ?? 1}</p>
                  </div>
                </div>
                <Badge variant={log.success ? 'secondary' : 'destructive'} className="text-[10px]">
                  {log.success ? 'Success' : 'Failed'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
    </ScrollArea>
  )
}
