import { getStore } from '@netlify/blobs'
import { handlePracticeJournalRequest } from '../lib/practiceJournal.mjs'

// One blob per entry (`<slug>/<id>`), so saving never rewrites older ones
// and two arriving together can't overwrite each other. Ids start with the
// time, so the newest are the last keys.
function blobStore() {
  const store = getStore({ name: 'practice-journal', consistency: 'strong' })

  return {
    async list(slug, limit) {
      const { blobs } = await store.list({ prefix: `${slug}/` })
      const newest = blobs.map((blob) => blob.key).sort().reverse().slice(0, limit)
      const entries = await Promise.all(newest.map((key) => store.get(key, { type: 'json' })))
      return entries.filter(Boolean)
    },
    async add(slug, entry) {
      // Sent twice (beacon, then again on reopening) it's simply the same blob.
      await store.setJSON(`${slug}/${entry.id}`, entry)
    },
  }
}

export default async (request) => {
  const query = new URL(request.url).searchParams
  const bodyText = request.method === 'POST' ? await request.text() : ''
  let result
  try {
    result = await handlePracticeJournalRequest({ method: request.method, query, bodyText }, blobStore())
  } catch {
    result = { statusCode: 503, payload: { error: 'Try again' } }
  }

  return new Response(JSON.stringify(result.payload), {
    status: result.statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  })
}
