// Practice journal: after a session timer runs out, a logged-in person can
// rate the session 1-5 for satisfaction, focus and frustration and write a
// few notes. Entries are kept under their practice-log PIN and are private:
// only the person themselves, and Luke, can read them. Production keeps one
// blob per entry in Netlify Blobs (netlify/functions/practice-journal.mjs);
// local dev a gitignored JSON file (vite.config.js).
//
// GET ?pin=1234                        { name, entries } for that person
// GET ?pin=<Luke's>&student=slug       { name, entries } for anyone, for Luke
// GET ?pin=<Luke's>&people=1           { people: [{ slug, name }] } for Luke
// POST { pin, entry: { id, tool, day, at, satisfaction, focus, frustration, notes } }
//
// Entries come back newest first, at most MAX_LISTED of them.

import { STUDENTS, PRACTICE_ONLY } from './students.mjs'
import { PRACTICE_TOOLS, findByPin } from './practiceLog.mjs'

export const JOURNAL_RATINGS = ['satisfaction', 'focus', 'frustration']
export const MAX_NOTES = 4000
export const MAX_LISTED = 200

const MAX_BODY_BYTES = 10000
const OWNER_SLUG = 'luke-markham'
const PEOPLE = { ...STUDENTS, ...PRACTICE_ONLY }

const isRating = (value) => value === null || (Number.isInteger(value) && value >= 1 && value <= 5)

export function sanitizeEntry(entry) {
  if (!entry || typeof entry !== 'object') return null
  const { id, tool, day, at, notes } = entry
  // Ids start with the time in base 36, so they sort oldest to newest.
  if (typeof id !== 'string' || !/^[0-9a-z]{8}-[0-9a-z]{4,16}$/.test(id)) return null
  if (!PRACTICE_TOOLS.includes(tool)) return null
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return null
  if (typeof at !== 'string' || Number.isNaN(Date.parse(at))) return null
  const ratings = Object.fromEntries(JOURNAL_RATINGS.map((name) => [name, entry[name] ?? null]))
  if (!Object.values(ratings).every(isRating)) return null
  if (typeof notes !== 'string' || notes.length > MAX_NOTES) return null
  const trimmed = notes.trim()
  // An entry with nothing in it isn't worth keeping.
  if (!trimmed && Object.values(ratings).every((value) => value === null)) return null
  return { id, tool, day, at: new Date(at).toISOString(), ...ratings, notes: trimmed }
}

const json = (statusCode, payload) => ({ statusCode, payload })

/**
 * @param {{ method: string, query: URLSearchParams, bodyText: string }} request
 * @param {{ list(slug, limit): Promise<object[]>, add(slug, entry): Promise<void> }} store
 *   list gives the newest `limit` entries, newest first
 */
export async function handlePracticeJournalRequest({ method, query, bodyText }, store) {
  if (method === 'GET') {
    const person = findByPin(query.get('pin'))
    if (!person) return json(404, { error: 'Unknown PIN' })
    const isOwner = person.slug === OWNER_SLUG

    if (query.get('people') !== null) {
      if (!isOwner) return json(403, { error: 'Not allowed' })
      const people = Object.entries(PEOPLE).filter(([, entry]) => entry.pin).map(([slug, entry]) => ({ slug, name: entry.name }))
      return json(200, { people })
    }

    const slug = query.get('student')
    if (slug !== null && slug !== person.slug) {
      if (!isOwner) return json(403, { error: 'Not allowed' })
      if (!Object.hasOwn(PEOPLE, slug)) return json(404, { error: 'Not found' })
      return json(200, { name: PEOPLE[slug].name, entries: await store.list(slug, MAX_LISTED) })
    }
    return json(200, { name: person.name, entries: await store.list(person.slug, MAX_LISTED) })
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
    const entry = sanitizeEntry(body.entry)
    if (!entry) return json(400, { error: 'Bad entry' })
    await store.add(person.slug, entry)
    return json(200, { ok: true, logged: entry.id })
  }

  return json(405, { error: 'Method not allowed' })
}
