// The practice journal from this browser: session notes written when a
// session timer runs out, kept under the practice PIN
// (netlify/lib/practiceJournal.mjs). Entries are queued here until the
// server has them, like practice time, so notes written offline or on a
// closing page aren't lost.

import { readPracticePin } from './practiceLog.js'

const ENDPOINT = '/.netlify/functions/practice-journal'
const OUTBOX_KEY = 'practice-journal-outbox'

export const JOURNAL_RATINGS = [
  { name: 'satisfaction', label: 'Satisfaction' },
  { name: 'focus', label: 'Focus' },
  { name: 'frustration', label: 'Frustration' },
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
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Without storage the entry is sent once and not retried.
  }
}

function localDay(date) {
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

let flushing = false

export async function flushPracticeJournal() {
  if (flushing) return
  const queued = readJson(OUTBOX_KEY, [])
  if (queued.length === 0) return
  flushing = true
  try {
    for (const item of queued) {
      const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) })
      // Sent, or never going to be accepted: off the queue either way.
      if (response.ok || response.status === 404 || response.status === 400) {
        writeJson(OUTBOX_KEY, readJson(OUTBOX_KEY, []).filter((queuedItem) => queuedItem.entry.id !== item.entry.id))
      }
    }
  } catch {
    // Offline: the queue keeps them.
  } finally {
    flushing = false
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => {
    for (const item of readJson(OUTBOX_KEY, [])) {
      navigator.sendBeacon?.(ENDPOINT, new Blob([JSON.stringify(item)], { type: 'application/json' }))
    }
  })
}

/**
 * Saves a journal entry for whoever's PIN is remembered here. `ratings` is
 * { satisfaction, focus, frustration }, each 1-5 or null. Returns false
 * when there's no PIN or nothing to save.
 */
export function saveJournalEntry({ tool, ratings, notes }) {
  const person = readPracticePin()
  const trimmed = notes.trim()
  const hasRating = Object.values(ratings).some((value) => value !== null)
  if (!person || (!trimmed && !hasRating)) return false
  const now = new Date()
  const entry = {
    id: `${now.getTime().toString(36).padStart(8, '0')}-${Math.random().toString(36).slice(2, 10).padEnd(4, '0')}`,
    tool,
    day: localDay(now),
    at: now.toISOString(),
    ...ratings,
    notes: trimmed.slice(0, 4000),
  }
  writeJson(OUTBOX_KEY, [...readJson(OUTBOX_KEY, []), { pin: person.pin, entry }])
  flushPracticeJournal()
  return true
}

// Entries still on their way to the server, for showing alongside its own.
function pendingEntries(pin) {
  return readJson(OUTBOX_KEY, []).filter((item) => item.pin === pin).map((item) => item.entry)
}

/**
 * { name, entries } for `pin`, or with `slug` that person's (only Luke's PIN
 * may ask for someone else's). Null when the server says no.
 */
export async function fetchJournal(pin, slug = null) {
  await flushPracticeJournal()
  const params = new URLSearchParams({ pin })
  if (slug) params.set('student', slug)
  const response = await fetch(`${ENDPOINT}?${params}`)
  if (response.status === 403 || response.status === 404) return null
  if (!response.ok) throw new Error('Journal unavailable')
  const data = await response.json()
  // Only your own journal picks up what this browser hasn't sent yet.
  const ids = new Set(data.entries.map((entry) => entry.id))
  const pending = slug ? [] : pendingEntries(pin).filter((entry) => !ids.has(entry.id))
  const entries = [...pending, ...data.entries].sort((a, b) => (a.id < b.id ? 1 : -1))
  return { name: data.name, entries }
}

// [{ slug, name }] of everyone with a PIN, for Luke's journal picker.
export async function fetchJournalPeople(pin) {
  const response = await fetch(`${ENDPOINT}?pin=${encodeURIComponent(pin)}&people=1`)
  if (!response.ok) return null
  return (await response.json()).people
}
