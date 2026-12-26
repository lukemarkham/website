// Practice time from this browser: whoever's PIN is remembered here, and
// how long each tool was in use. The server keeps the totals
// (netlify/lib/practiceLog.mjs).
//
// A tool is in use while it plays (usePracticeLog(tool, isPlaying)), or,
// for tools with nothing to start, while someone is working the page
// (useRecentActivity). Time stops while the tab is hidden and picks up when
// it's back, except with `background`: a tool whose click is sounding counts on
// a hidden tab or a dark screen, since the player is still playing to it. Time
// the computer spent asleep never counts. Each stretch becomes a session, queued
// here until the server
// confirms it, so nothing is lost offline; a closing page also sends the
// queue by beacon, and the server counts a resent session once.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const PIN_KEY = 'practice-pin'
const OUTBOX_KEY = 'practice-log-outbox'
const ENDPOINT = '/.netlify/functions/practice-log'
// Shorter stretches (a stray click on Start) aren't practice.
const MIN_SECONDS = 10
// Without a transport, a page counts as in use this long after the last
// key, click or note.
const ACTIVITY_WINDOW_MS = 90 * 1000
// A gap this long between beats of the hook's heartbeat means the computer
// slept; even a hidden tab's timers run at least once a minute.
const HEARTBEAT_MS = 15 * 1000
const ASLEEP_AFTER_MS = 2 * 60 * 1000

export const PRACTICE_TOOL_LABELS = {
  metronome: 'Metronome',
  'tempo-guessr': 'Tempo Guessr',
  fill: 'Fill Generator',
  sticking: 'Sticking Generator',
  rudiments: 'Rudiments',
  independence: 'Independence',
  'sight-reading': 'Sight Reading',
  'ear-training': 'Ear Trainer',
  'chord-progressions': 'Chord Progressions',
  'metronome-drums': 'Metronome (drums)',
  'metronome-keys': 'Metronome (keys)',
  'metronome-drums-independence': 'Metronome (drums: independence)',
  'metronome-drums-sticking': 'Metronome (drums: sticking)',
  'metronome-drums-vocab': 'Metronome (drums: vocab)',
}

// A timed metronome session ends by asking what it was for, so its time
// can count as drum or keyboard practice instead. Drum time is split into
// the drum practice tasks on Luke's Command Calendar (~/calendar,
// practice-sync.js); plain `metronome-drums` is drum practice of no
// particular kind.
export const METRONOME_CATEGORIES = [
  {
    tool: 'metronome-drums',
    label: 'Drums',
    parts: [
      { tool: 'metronome-drums-independence', label: 'Independence' },
      { tool: 'metronome-drums-sticking', label: 'Sticking' },
      { tool: 'metronome-drums-vocab', label: 'Vocab' },
      { tool: 'metronome-drums', label: 'General' },
    ],
  },
  { tool: 'metronome-keys', label: 'Keys' },
  { tool: 'metronome', label: 'Neither' },
]

function readJson(key, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Without storage, practice simply isn't logged from this browser.
  }
}

const listeners = new Set()

export function readPracticePin() {
  return readJson(PIN_KEY, null)
}

// { pin, name } once the server knows the PIN, or null to forget it.
export function rememberPracticePin(person) {
  writeJson(PIN_KEY, person)
  listeners.forEach((listener) => listener(person))
  if (person) flushPracticeLog()
}

// Calls `listener(person)` whenever the remembered PIN changes; returns the
// unsubscribe.
export function onPracticePinChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function usePracticePin() {
  const [person, setPerson] = useState(readPracticePin)
  useEffect(() => {
    listeners.add(setPerson)
    return () => listeners.delete(setPerson)
  }, [])
  return person
}

// The person's days ({ 'YYYY-MM-DD': { tool: seconds } }) and name, or
// null for a PIN the server doesn't know.
export async function lookUpPracticePin(pin) {
  const response = await fetch(`${ENDPOINT}?pin=${encodeURIComponent(pin)}`)
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Practice log unavailable')
  return response.json()
}

// The sessions logged on one day, earliest first. Only for Luke's own log.
export async function fetchDaySessions(pin, day) {
  const response = await fetch(`${ENDPOINT}?pin=${encodeURIComponent(pin)}&day=${day}`)
  if (!response.ok) throw new Error('Practice log unavailable')
  const { sessions } = await response.json()
  return sessions
    .map((session) => ({ ...session, startedAt: sessionStart(session.id) }))
    .sort((a, b) => (a.startedAt?.getTime() ?? 0) - (b.startedAt?.getTime() ?? 0))
}

// Deletes one of Luke's sessions for good; resolves his days without it.
export async function deletePracticeSession(pin, id) {
  const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin, remove: id }) })
  if (!response.ok) throw new Error('Practice log unavailable')
  return (await response.json()).days
}

// Session ids start with the start time (queueSession); null for one that
// was added by hand.
function sessionStart(id) {
  const time = /^([0-9a-z]{8})-/.exec(id)?.[1]
  return time ? new Date(parseInt(time, 36)) : null
}

export async function fetchStudentPractice(slug) {
  const response = await fetch(`${ENDPOINT}?student=${encodeURIComponent(slug)}`)
  if (!response.ok) throw new Error('Practice log unavailable')
  return (await response.json()).days
}

function localDay(date) {
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// A held session waits in the queue, unsent, until releaseHeldPractice
// says which tool it counts for.
function queueSession(tool, startedAt, seconds, held) {
  const person = readPracticePin()
  if (!person || seconds < MIN_SECONDS) return
  const id = `${startedAt.getTime().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  const session = { id, tool, day: localDay(startedAt), seconds: Math.min(Math.round(seconds), 6 * 60 * 60) }
  writeJson(OUTBOX_KEY, [...readJson(OUTBOX_KEY, []), { pin: person.pin, session, ...(held && { held: true }) }])
}

// Sends the held sessions of `tool` as `asTool`.
export function releaseHeldPractice(tool, asTool = tool) {
  writeJson(OUTBOX_KEY, readJson(OUTBOX_KEY, []).map((item) => (
    item.held && item.session.tool === tool ? { pin: item.pin, session: { ...item.session, tool: asTool } } : item
  )))
  flushPracticeLog()
}

// Held over from a page that closed before its question was answered: they
// count as they were.
function releaseAllHeldPractice() {
  writeJson(OUTBOX_KEY, readJson(OUTBOX_KEY, []).map(({ pin, session }) => ({ pin, session })))
}

const sendable = () => readJson(OUTBOX_KEY, []).filter((item) => !item.held)

let flushing = false

export async function flushPracticeLog() {
  if (flushing) return
  const queued = sendable()
  if (queued.length === 0) return
  flushing = true
  try {
    for (const pin of new Set(queued.map((item) => item.pin))) {
      const sessions = queued.filter((item) => item.pin === pin).map((item) => item.session).slice(0, 50)
      const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin, sessions }) })
      // Sent, or never going to be accepted (a PIN since removed): either way
      // off the queue. Anything else waits for the next try.
      if (response.ok || response.status === 404 || response.status === 400) {
        const done = new Set(sessions.map((session) => session.id))
        writeJson(OUTBOX_KEY, readJson(OUTBOX_KEY, []).filter((item) => !done.has(item.session.id)))
      }
    }
  } catch {
    // Offline: the queue keeps them.
  } finally {
    flushing = false
  }
}

function beaconPracticeLog() {
  const queued = sendable()
  for (const pin of new Set(queued.map((item) => item.pin))) {
    const sessions = queued.filter((item) => item.pin === pin).map((item) => item.session).slice(0, 50)
    navigator.sendBeacon?.(ENDPOINT, new Blob([JSON.stringify({ pin, sessions })], { type: 'application/json' }))
  }
}

let releasedOnLoad = false

/**
 * Logs `tool` as practised for as long as `isActive` is true and the page
 * is showing. With `hold`, time is kept back for releaseHeldPractice.
 */
export function usePracticeLog(tool, isActive, { hold = false, background = false } = {}) {
  const startedRef = useRef(null)
  const lastSeenRef = useRef(0)
  const holdRef = useRef(hold)

  useLayoutEffect(() => {
    holdRef.current = hold
  }, [hold])

  useEffect(() => {
    if (!releasedOnLoad) {
      releasedOnLoad = true
      releaseAllHeldPractice()
    }
    flushPracticeLog()
  }, [])

  useEffect(() => {
    const begin = () => {
      if (startedRef.current) return
      if (background || document.visibilityState === 'visible') {
        startedRef.current = new Date()
        lastSeenRef.current = Date.now()
      }
    }
    const end = () => {
      const started = startedRef.current
      if (!started) return
      startedRef.current = null
      const asleep = Date.now() - lastSeenRef.current > ASLEEP_AFTER_MS
      const until = asleep ? lastSeenRef.current : Date.now()
      queueSession(tool, started, (until - started.getTime()) / 1000, holdRef.current)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (!background) end()
        beaconPracticeLog()
      } else if (isActive) {
        begin()
        flushPracticeLog()
      }
    }
    const onPageHide = () => {
      end()
      beaconPracticeLog()
    }
    const heartbeat = window.setInterval(() => {
      if (!startedRef.current) return
      if (Date.now() - lastSeenRef.current > ASLEEP_AFTER_MS) {
        end()
        if (isActive) begin()
      } else {
        lastSeenRef.current = Date.now()
      }
    }, HEARTBEAT_MS)

    if (isActive) begin()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
      window.clearInterval(heartbeat)
      end()
      flushPracticeLog()
    }
  }, [tool, isActive, background])
}

// Pages without a transport call this on anything that isn't a key or a
// click, like a note from a MIDI keyboard.
export function notePracticeActivity() {
  window.dispatchEvent(new Event('practice-activity'))
}

/** True while a key, click or note came in the last 90 seconds. */
export function useRecentActivity() {
  const [isActive, setIsActive] = useState(false)
  const timeoutRef = useRef(0)

  useEffect(() => {
    const onActivity = () => {
      setIsActive(true)
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = window.setTimeout(() => setIsActive(false), ACTIVITY_WINDOW_MS)
    }
    const events = ['pointerdown', 'keydown', 'practice-activity']
    events.forEach((name) => window.addEventListener(name, onActivity))
    return () => {
      events.forEach((name) => window.removeEventListener(name, onActivity))
      window.clearTimeout(timeoutRef.current)
    }
  }, [])

  return isActive
}

// Totals from a person's days, for showing: this week (the last 7 days
// including today), all time, the daily average and each tool's share of
// them, and the current streak of days in a row. The daily average is over
// the last 30 days, or since the first day logged when that's sooner, rest
// days included.
export function summarizePractice(days, today = new Date()) {
  const dayKey = (offset) => {
    const date = new Date(today)
    date.setDate(date.getDate() - offset)
    return localDay(date)
  }
  const sum = (tools) => Object.values(tools ?? {}).reduce((total, seconds) => total + seconds, 0)
  const week = new Set(Array.from({ length: 7 }, (_, offset) => dayKey(offset)))
  const logged = Object.keys(days).filter((day) => sum(days[day]) > 0).sort()
  const sinceFirst = logged.length ? Math.round((Date.parse(dayKey(0)) - Date.parse(logged[0])) / 86400000) + 1 : 1
  const averageDays = Math.max(1, Math.min(30, sinceFirst))
  const averageWindow = new Set(Array.from({ length: averageDays }, (_, offset) => dayKey(offset)))

  const tools = {}
  let allTime = 0
  let weekTotal = 0
  let averageTotal = 0
  for (const [day, byTool] of Object.entries(days)) {
    for (const [tool, seconds] of Object.entries(byTool)) {
      tools[tool] ??= { week: 0, allTime: 0, dailyAverage: 0 }
      tools[tool].allTime += seconds
      allTime += seconds
      if (week.has(day)) {
        tools[tool].week += seconds
        weekTotal += seconds
      }
      if (averageWindow.has(day)) {
        tools[tool].dailyAverage += seconds / averageDays
        averageTotal += seconds
      }
    }
  }
  // A streak still counts today before anything is logged today.
  let streak = 0
  for (let offset = sum(days[dayKey(0)]) > 0 ? 0 : 1; sum(days[dayKey(offset)]) > 0; offset += 1) streak += 1
  return { week: weekTotal, allTime, dailyAverage: averageTotal / averageDays, averageDays, streak, tools }
}

export { localDay }
