// Practice time: every practice tool reports how long it was in use, tagged
// with the four-digit PIN a student (or Luke) entered, and their page shows
// the totals. Low stakes, so a PIN is all it takes; an unknown PIN logs
// nothing.
//
// Each person's time is kept as one summary, seconds per tool per day (the
// day as the player's own calendar date), plus a marker per session so a
// session sent twice (a page closing sends it by beacon, then again when it
// reopens) counts once. Production keeps both in Netlify Blobs
// (netlify/functions/practice-log.mjs); local dev in a gitignored JSON file
// (vite.config.js).
//
// Luke can delete sessions from his own log. A deleted session's marker stays,
// flagged `removed`, so the same session arriving again isn't counted.
//
// GET ?pin=1234       { name, days } for the person with that PIN
// GET ?student=slug   { days } for a student page
// GET ?pin=<Luke's>&day=YYYY-MM-DD   { sessions } of his that day
// POST { pin, sessions: [{ id, tool, day, seconds }] }
// POST { pin: <Luke's>, remove: id }   { days } once the session is gone

import { STUDENTS, PRACTICE_ONLY } from './students.mjs'

export const PRACTICE_TOOLS = ['metronome', 'tempo-guessr', 'fill', 'sticking', 'rudiments', 'independence', 'sight-reading', 'ear-training', 'chord-progressions', 'metronome-drums', 'metronome-keys', 'metronome-drums-independence', 'metronome-drums-sticking', 'metronome-drums-vocab']

const MAX_SESSIONS = 50
const MAX_SECONDS = 6 * 60 * 60
const MAX_BODY_BYTES = 10000

const OWNER_SLUG = 'luke-markham'
const PEOPLE = { ...STUDENTS, ...PRACTICE_ONLY }

export function findByPin(pin) {
  if (typeof pin !== 'string' || !/^\d{4}$/.test(pin)) return null
  const entry = Object.entries(PEOPLE).find(([, person]) => person.pin === pin)
  return entry ? { slug: entry[0], name: entry[1].name } : null
}

const isSessionId = (id) => typeof id === 'string' && /^[\w-]{8,64}$/.test(id)
const isDay = (day) => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day))

// Browser session ids start with the start time in base 36, which narrows
// down a day's sessions without reading them all. Any other id might be from
// any day.
export function mayBeOnDay(id, day) {
  const time = /^([0-9a-z]{8})-/.exec(id)?.[1]
  return !time || Math.abs(parseInt(time, 36) - Date.parse(`${day}T12:00:00Z`)) < 48 * 60 * 60 * 1000
}

// Takes a session's time back out of the day it was logged on.
export function subtractSession(days, { tool, day, seconds }) {
  const left = Math.max(0, (days[day]?.[tool] ?? 0) - seconds)
  const tools = { ...days[day], [tool]: left }
  if (left === 0) delete tools[tool]
  const next = { ...days, [day]: tools }
  if (Object.keys(tools).length === 0) delete next[day]
  return next
}

function sanitizeSession(session) {
  if (!session || typeof session !== 'object') return null
  const { id, tool, day, seconds } = session
  if (!isSessionId(id)) return null
  if (!PRACTICE_TOOLS.includes(tool)) return null
  if (!isDay(day)) return null
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_SECONDS) return null
  return { id, tool, day, seconds }
}

const json = (statusCode, payload) => ({ statusCode, payload })

/**
 * @param {{ method: string, query: URLSearchParams, bodyText: string }} request
 * @param {{ getDays(slug): Promise<object>, addSession(slug, session): Promise<void> }} store
 *   addSession adds the session's seconds to the summary unless its id was
 *   already counted; getSessions(slug, day) lists a day's sessions, and
 *   removeSession(slug, id) takes one out, false if there's no such session
 */
export async function handlePracticeLogRequest({ method, query, bodyText }, store) {
  if (method === 'GET') {
    const pin = query.get('pin')
    if (pin !== null) {
      const person = findByPin(pin)
      if (!person) return json(404, { error: 'Unknown PIN' })
      const day = query.get('day')
      if (day !== null) {
        if (person.slug !== OWNER_SLUG) return json(403, { error: 'Not allowed' })
        if (!isDay(day)) return json(400, { error: 'Bad day' })
        return json(200, { sessions: await store.getSessions(person.slug, day) })
      }
      return json(200, { name: person.name, days: await store.getDays(person.slug) })
    }
    const slug = query.get('student')
    if (typeof slug === 'string' && Object.hasOwn(STUDENTS, slug)) {
      return json(200, { days: await store.getDays(slug) })
    }
    return json(404, { error: 'Not found' })
  }

  if (method === 'POST') {
    if (bodyText.length > MAX_BODY_BYTES) return json(413, { error: 'Too large' })
    let body
    try {
      body = JSON.parse(bodyText)
    } catch {
      return json(400, { error: 'Not JSON' })
    }
    const person = findByPin(body?.pin)
    if (!person) return json(404, { error: 'Unknown PIN' })
    if (body.remove !== undefined) {
      if (person.slug !== OWNER_SLUG) return json(403, { error: 'Not allowed' })
      if (!isSessionId(body.remove)) return json(400, { error: 'Bad session' })
      if (!(await store.removeSession(person.slug, body.remove))) return json(404, { error: 'No such session' })
      return json(200, { days: await store.getDays(person.slug) })
    }
    if (!Array.isArray(body.sessions) || body.sessions.length > MAX_SESSIONS) return json(400, { error: 'Bad sessions' })
    const sessions = body.sessions.map(sanitizeSession)
    if (sessions.some((session) => !session)) return json(400, { error: 'Bad session' })
    for (const session of sessions) await store.addSession(person.slug, session)
    return json(200, { ok: true, logged: sessions.map((session) => session.id) })
  }

  return json(405, { error: 'Method not allowed' })
}
