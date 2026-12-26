import { getStore } from '@netlify/blobs'
import { handlePracticeLogRequest, mayBeOnDay, subtractSession } from '../lib/practiceLog.mjs'

// Per person, a summary blob (`<slug>`: seconds per day per tool) and a
// marker blob per session (`<slug>/session/<id>`). The summary is updated
// with a conditional write, retried, so two sessions arriving together both
// count.
function blobStore() {
  const store = getStore({ name: 'practice-log', consistency: 'strong' })

  return {
    async getDays(slug) {
      return (await store.get(slug, { type: 'json' }))?.days ?? {}
    },
    async addSession(slug, session) {
      const marker = `${slug}/session/${session.id}`
      if (await store.getMetadata(marker)) return
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const current = await store.getWithMetadata(slug, { type: 'json' })
        const days = current?.data?.days ?? {}
        const day = (days[session.day] ??= {})
        day[session.tool] = (day[session.tool] ?? 0) + session.seconds
        const options = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true }
        const { modified } = await store.setJSON(slug, { days }, options)
        if (modified) {
          await store.setJSON(marker, session)
          return
        }
      }
      throw new Error('Practice log busy')
    },
    async getSessions(slug, day) {
      const prefix = `${slug}/session/`
      const { blobs } = await store.list({ prefix })
      const keys = blobs.map((blob) => blob.key).filter((key) => mayBeOnDay(key.slice(prefix.length), day))
      const sessions = await Promise.all(keys.map((key) => store.get(key, { type: 'json' })))
      return sessions.filter((session) => session?.day === day && !session.removed)
    },
    // The marker is flagged first, conditionally, so two deletes of the same
    // session can't both take its time out.
    async removeSession(slug, id) {
      const marker = `${slug}/session/${id}`
      const found = await store.getWithMetadata(marker, { type: 'json' })
      if (!found) return false
      if (found.data.removed) return true
      const claim = await store.setJSON(marker, { ...found.data, removed: true }, { onlyIfMatch: found.etag })
      if (!claim.modified) return true
      try {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const current = await store.getWithMetadata(slug, { type: 'json' })
          if (!current) return true
          const days = subtractSession(current.data.days ?? {}, found.data)
          const { modified } = await store.setJSON(slug, { days }, { onlyIfMatch: current.etag })
          if (modified) return true
        }
        throw new Error('Practice log busy')
      } catch (error) {
        await store.setJSON(marker, found.data)
        throw error
      }
    },
  }
}

export default async (request) => {
  const query = new URL(request.url).searchParams
  const bodyText = request.method === 'POST' ? await request.text() : ''
  let result
  try {
    result = await handlePracticeLogRequest({ method: request.method, query, bodyText }, blobStore())
  } catch {
    result = { statusCode: 503, payload: { error: 'Try again' } }
  }

  return new Response(JSON.stringify(result.payload), {
    status: result.statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
