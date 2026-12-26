import './App.css'
import { BrowserRouter, Routes, Route, Link, Navigate, useParams, useLocation, useNavigate } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { photographyShots } from './data/photography'
import { reviews } from './data/reviews'
import { WORLD_DOTS } from './data/worldDots'
import homePhoto from './assets/hero-photos-optimized/IMG_20230805_203444.webp'
import './home.css'
import { PROGRESSION_LEVELS, PROGRESSION_STYLES, progressions, styleOf } from './data/progressions'
import { arrangementToMidi, midiFilename } from './lib/midi'
import {
  POINTS_PER_CHORD,
  KEYS,
  chordSymbol,
  gradeAnswer,
  keyForMode,
  midiNoteLabel,
  midiToFreq,
  qualityLabel,
  recogniseChord,
  romanLabel,
  shadeProgression,
} from './lib/harmony'
import { connectMidi, isMidiSupported } from './lib/midiInput'
import {
  METRONOME_CATEGORIES,
  PRACTICE_TOOL_LABELS,
  deletePracticeSession,
  fetchDaySessions,
  fetchStudentPractice,
  localDay,
  lookUpPracticePin,
  readPracticePin,
  releaseHeldPractice,
  rememberPracticePin,
  summarizePractice,
  usePracticeLog,
  usePracticePin,
  useRecentActivity,
} from './lib/practiceLog'
import { fetchAnswerStatsByPin, fetchStudentAnswerStats, useAnswerStats, useAnswerTimer } from './lib/answerStats'
import { RememberedSettings, useSetting } from './lib/userSettings'
import { JOURNAL_RATINGS, fetchJournal, fetchJournalPeople, saveJournalEntry } from './lib/practiceJournal'
import { useScreenWakeLock } from './lib/wakeLock'
import { RUDIMENTS, RUDIMENT_FAMILIES, RUDIMENT_NUMBERS, parseGroup, pickRudiment } from './lib/rudiments'
import { renderRudiment } from './lib/rudimentNotation'
import { answerWeight, pickWeighted as pickByWeight, typicalAnswerTime } from './lib/answerWeights'
import { loadVexFlow, renderFillNotation } from './lib/fillNotation'
import { DRUM_KEYS, renderDrumNotation } from './lib/drumNotation'
import { renderChartNotation, revealChart } from './lib/chartNotation'
import { SET_UP_FEELS, SET_UP_FILL_LENGTHS, SET_UP_LENGTHS, generateSetUpPhrase, performPhrase } from './lib/setUps'
import { arrangeBand } from './lib/setUpBand'
import { HAND_CYCLE_BEATS, HAND_RATES, RUDIMENT_CHANCE, drawHandSticking, drawRudiment, rudimentsFor, strokeGrace, strokeHand } from './lib/handStickings'
import {
  COUNT_SYLLABLES,
  INSTRUMENTS,
  generateIndependenceExercise,
  isHand,
  limbName,
} from './lib/independence'
import { MIN_NOTES, PROGRESSIONS as KEYBOARD_PROGRESSIONS, PROGRESSION_TYPES, matchesChord, randomQuestion } from './lib/chordProgressions'
import { createLivePiano } from './lib/livePiano'
import { createPianoSampler } from './lib/pianoSampler'
import {
  BASS_INSTRUMENTS,
  CHORD_INSTRUMENTS,
  PATTERNS,
  REFERENCE_INSTRUMENT,
  buildArrangement,
  createEngine,
  playArrangement,
  playLiveNote,
} from './lib/chordSynth'

const YOUTUBE_PLAYLIST_ID = 'PLb3uq0jpJ8q-KEpFbTwJdOXcoNcaZoneA'
const SPOTIFY_PLAYLIST_ID = '63XW9ECd3X1hKJIMR0T7fr'
const SOUNDBETTER_MAP_URL = 'https://soundbetter.com/profiles/45761-luke-markham/map'
const SOUNDBETTER_MAP_IMAGE = '/.netlify/functions/soundbetter-map'
const REVERB_SHOP_SLUG = import.meta.env.VITE_REVERB_SHOP_SLUG || 'lukes-gear-emporium-220'
const REVERB_SHOP_URL = import.meta.env.VITE_REVERB_SHOP_URL || `https://reverb.com/shop/${REVERB_SHOP_SLUG}`
const REVERB_EMBED_SCRIPT_URL = 'https://d1g5417jjjo7sf.cloudfront.net/assets/embed/reverb.js'
const JQUERY_SCRIPT_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jquery/2.1.3/jquery.min.js'
const TWITCH_STATUS_ENDPOINT = '/.netlify/functions/twitch-status'
const TWITCH_POLL_INTERVAL_MS = 90_000
const TWITCH_DISMISSED_STREAM_KEY = 'lm-twitch-dismissed-stream'
const METRONOME_TICKS_PER_BEAT = 12
const METRONOME_LOOKAHEAD_MS = 25
const METRONOME_SCHEDULE_AHEAD_SECONDS = 0.12

const METRONOME_SUBDIVISIONS = [
  {
    id: 'beat',
    label: 'Beat',
    description: 'Quarter-note pulse after beat 1',
    defaultProbability: 100,
    ticks: [0],
    frequency: 920,
    volume: 0.26,
  },
  {
    id: 'eighth',
    label: '8th Offbeats',
    description: 'The “and” of each beat',
    defaultProbability: 0,
    ticks: [6],
    frequency: 720,
    volume: 0.18,
  },
  {
    id: 'sixteenth',
    label: '16th Offbeats',
    description: 'The e and a partials',
    defaultProbability: 0,
    ticks: [3, 9],
    frequency: 580,
    volume: 0.14,
  },
  {
    id: 'triplet',
    label: 'Triplet Partials',
    description: 'Middle triplet notes',
    defaultProbability: 0,
    ticks: [4, 8],
    frequency: 660,
    volume: 0.14,
  },
]

const pageShellStyle = {
  width: '100%',
  maxWidth: '1180px',
  margin: '0 auto',
  padding: 'clamp(24px, 4vw, 56px)',
  boxSizing: 'border-box',
  textAlign: 'center',
}

const sectionStyle = {
  marginBottom: '22px',
  padding: 'clamp(24px, 3vw, 38px)',
  border: '1px solid var(--surface-border)',
  borderRadius: '10px',
  background: 'var(--surface)',
  boxShadow: 'var(--surface-shadow)',
  backdropFilter: 'blur(18px)',
}

const titleStyle = {
  fontSize: 'clamp(42px, 8vw, 86px)',
  lineHeight: 0.92,
  letterSpacing: 0,
  margin: '0 0 20px',
}

const introStyle = {
  fontSize: 'clamp(16px, 2.3vw, 20px)',
  lineHeight: 1.75,
  margin: '0 auto 28px',
  maxWidth: '720px',
  color: 'var(--text-soft)',
}

const sectionHeadingStyle = {
  fontSize: 'clamp(26px, 4vw, 40px)',
  letterSpacing: 0,
  margin: '0 0 14px',
}

const mutedTextStyle = {
  color: 'var(--text-muted)',
  lineHeight: 1.75,
  margin: 0,
}

const cardStyle = {
  padding: '26px',
  borderRadius: '10px',
  border: '1px solid var(--surface-border)',
  background: 'var(--card-surface)',
  boxShadow: '0 16px 44px rgba(0, 0, 0, 0.26)',
}

const buttonRowStyle = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  justifyContent: 'center',
}

const metaStyle = {
  display: 'inline-block',
  marginBottom: '18px',
  padding: '7px 11px',
  borderRadius: '4px',
  border: '1px solid var(--accent-border)',
  background: 'var(--accent-soft)',
  color: 'var(--accent-quiet)',
  fontSize: '11px',
  textTransform: 'uppercase',
  letterSpacing: 0,
}

// localStorage throws in private browsing on some browsers, and a live card is
// never worth taking the page down for.
function readDismissedStreamId() {
  try {
    return window.localStorage.getItem(TWITCH_DISMISSED_STREAM_KEY)
  } catch {
    return null
  }
}

function TwitchLiveCard() {
  const [stream, setStream] = useState(null)
  const [dismissedStreamId, setDismissedStreamId] = useState(readDismissedStreamId)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    async function checkLiveStatus() {
      try {
        const response = await fetch(TWITCH_STATUS_ENDPOINT, { signal: controller.signal })
        if (!response.ok) {
          setStream(null)
          return
        }

        const data = await response.json()
        setStream(data.live ? data : null)
      } catch (error) {
        if (error.name === 'AbortError') {
          return
        }

        // Offline, blocked, or the endpoint is not deployed yet — stay hidden.
        setStream(null)
      }
    }

    checkLiveStatus()

    // Poll so the card appears mid-visit when the stream starts, and clears
    // itself when it ends.
    const intervalId = setInterval(checkLiveStatus, TWITCH_POLL_INTERVAL_MS)

    return () => {
      controller.abort()
      clearInterval(intervalId)
    }
  }, [])

  const playerSrc = useMemo(() => {
    if (!stream) {
      return ''
    }

    const url = new URL('https://player.twitch.tv/')
    url.searchParams.set('channel', stream.channel)
    // Twitch refuses to embed unless the embedding host is declared.
    url.searchParams.set('parent', window.location.hostname)
    url.searchParams.set('muted', muted ? 'true' : 'false')
    url.searchParams.set('autoplay', 'true')

    return url.toString()
  }, [stream, muted])

  const dismiss = useCallback(() => {
    if (!stream) {
      return
    }

    setDismissedStreamId(stream.streamId)

    try {
      window.localStorage.setItem(TWITCH_DISMISSED_STREAM_KEY, stream.streamId)
    } catch {
      // Dismissal still holds for this page view; it just will not persist.
    }
  }, [stream])

  // Dismissal is remembered per stream id, so the card stays gone for the rest
  // of this broadcast but returns for the next one.
  if (!stream || stream.streamId === dismissedStreamId) {
    return null
  }

  return (
    <aside className="twitch-card" aria-label="Live on Twitch">
      <div className="twitch-card-header">
        <span className="twitch-live-dot" aria-hidden="true" />
        <span className="twitch-live-label">Live now</span>
        <button
          type="button"
          className="twitch-dismiss"
          onClick={dismiss}
          aria-label="Dismiss the live stream notice"
        >
          ×
        </button>
      </div>
      <div
        className="twitch-player"
        style={stream.thumbnail ? { backgroundImage: `url(${stream.thumbnail})` } : undefined}
      >
        <iframe
          // Remounting on mute change is what actually applies the new setting.
          key={muted ? 'muted' : 'unmuted'}
          src={playerSrc}
          title={`${stream.channel} live on Twitch`}
          allow="autoplay; fullscreen"
          allowFullScreen
        />
      </div>
      {stream.title ? <p className="twitch-title">{stream.title}</p> : null}
      <p className="twitch-meta">
        {stream.game ? `${stream.game} · ` : ''}
        {stream.viewers.toLocaleString()} watching
      </p>
      <div className="twitch-actions">
        <button
          type="button"
          className="secondary-button twitch-action"
          onClick={() => setMuted((value) => !value)}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
        <a
          className="primary-button twitch-action"
          href={`https://www.twitch.tv/${stream.channel}`}
          target="_blank"
          rel="noreferrer"
        >
          Watch on Twitch
        </a>
      </div>
    </aside>
  )
}

// Drums and Keys open a further menu on hover, or on tap for touch screens.
const practiceToolMenu = [
  {
    label: 'Drums',
    tools: [
      { label: 'Fill Generator', to: '/fill-generator' },
      { label: 'Sticking Generator', to: '/sticking-generator' },
      { label: 'Rudiments', to: '/rudiments' },
      { label: 'Independence', to: '/independence' },
      { label: 'Sight Reading', to: '/sight-reading' },
    ],
  },
  { label: 'Keys', tools: [{ label: 'Chord Progressions', to: '/chord-progressions' }] },
  { label: 'Ear Trainer', to: '/ear-training' },
  { label: 'Metronome', to: '/metronome' },
  { label: 'Tempo Guessr', to: '/tempo-guessr' },
]

// Every page the practice log applies to: the tools in the menu (so a new
// tool there gets it too) and the stats page.
const PRACTICE_PATHS = new Set([
  ...practiceToolMenu.flatMap((item) => (item.tools ? item.tools.map((tool) => tool.to) : [item.to])),
  '/practice-stats',
  '/journal',
])

// The practice PIN, at the top right of every page: "Logged in as: <first name>"
// once it's entered, "Log In" until then. The menu holds the PIN form, the stats
// link and the way to change or stop.
function NavPracticePin() {
  const person = usePracticePin()
  return (
    <div className="nav-dropdown is-end nav-practice">
      <button type="button" className="nav-link nav-trigger" aria-haspopup="menu">
        {person ? <><span className="nav-practice-dot" aria-hidden="true" />Logged in as: {person.name.split(' ')[0]}</> : 'Log In'}
      </button>
      <div className="nav-dropdown-menu" role="menu">
        <PracticePin />
      </div>
    </div>
  )
}

function NavSubmenu({ label, tools }) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className={`nav-submenu${open ? ' is-open' : ''}`}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="dropdown-link nav-submenu-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
      </button>
      <div className="nav-submenu-menu" role="menu">
        {tools.map((tool) => (
          <Link className="dropdown-link" to={tool.to} key={tool.to}>
            {tool.label}
          </Link>
        ))}
      </div>
    </div>
  )
}

const services = [
  {
    path: '/session-work',
    title: 'Session Work and Production',
    copy: [
      'Remote and in-person drum tracking with parts shaped around the song, the artist, and the production.',
      'Arrangement support, editing, programming, and practical problem-solving for artists and producers.',
    ],
    contact: 'Ask About Sessions',
    subject: 'Session Work',
  },
  {
    path: '/live-performance',
    title: 'Live Performance',
    copy: ['Prepared, adaptable drum support for live dates, artist sets, rehearsals, and performance-focused projects.'],
    contact: 'Ask About Live Dates',
    subject: 'Live Performance',
  },
  {
    path: '/education',
    title: 'Education',
    copy: ['One-on-one instruction for students who want stronger time, better feel, cleaner technique, and a more musical approach to the kit.'],
    contact: 'Ask About Lessons',
    subject: 'Private Drum Lessons',
  },
]

// Off until the service pages have their copy; the pages themselves stay up.
const SHOW_SERVICES = false

// Off for now; the page itself stays up.
const SHOW_BOOK_LIST = false

// Asked in the browser, once per visit, since every page's nav wants the answer
// (Reverb turns Netlify's servers away). Gear Shop stays out of the nav if Reverb
// can't be reached.
let reverbListings = null

function useReverbHasListings() {
  const [hasListings, setHasListings] = useState(false)

  useEffect(() => {
    let cancelled = false
    reverbListings ??= fetch(`https://api.reverb.com/api/listings/all?shop=${REVERB_SHOP_SLUG}&per_page=1`, {
      headers: { 'Accept-Version': '3.0', Accept: 'application/hal+json' },
    })
      .then((response) => (response.ok ? response.json() : { total: 0 }))
      .then((data) => data.total > 0)
      .catch(() => false)
    reverbListings.then((value) => {
      if (!cancelled) setHasListings(value)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return hasListings
}

const socialLinks = [
  {
    label: 'Twitter',
    href: 'https://twitter.com/Luke_Markham',
    icon: 'M21.543 7.104c.015.211.015.423.015.636 0 6.507-4.954 14.01-14.01 14.01v-.003A13.94 13.94 0 0 1 0 19.539a9.88 9.88 0 0 0 7.287-2.041 4.93 4.93 0 0 1-4.6-3.42 4.916 4.916 0 0 0 2.223-.084A4.926 4.926 0 0 1 .96 9.167v-.062a4.887 4.887 0 0 0 2.235.616A4.928 4.928 0 0 1 1.67 3.148 13.98 13.98 0 0 0 11.82 8.292a4.929 4.929 0 0 1 8.39-4.49 9.868 9.868 0 0 0 3.128-1.196 4.941 4.941 0 0 1-2.165 2.724A9.828 9.828 0 0 0 24 4.555a10.019 10.019 0 0 1-2.457 2.549z',
  },
  {
    label: 'Twitch',
    href: 'https://www.twitch.tv/slywalker_sound',
    icon: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/user/lukemarkhamofficial',
    icon: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  },
  {
    label: 'Instagram',
    href: 'https://instagram.com/lukesmarkham',
    icon: 'M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678c-3.405 0-6.162 2.76-6.162 6.162 0 3.405 2.76 6.162 6.162 6.162 3.405 0 6.162-2.76 6.162-6.162 0-3.405-2.76-6.162-6.162-6.162zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405c0 .795-.646 1.44-1.44 1.44-.795 0-1.44-.646-1.44-1.44 0-.794.646-1.439 1.44-1.439.793-.001 1.44.645 1.44 1.439z',
  },
  {
    label: 'Spotify',
    href: 'https://open.spotify.com/user/lukemarkhamofficial',
    icon: 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',
  },
]

// The same masthead on every page; practice pages get a shorter one without
// the social icons, so the tool stays on screen.
function SiteNav() {
  const { pathname } = useLocation()
  const hasGear = useReverbHasListings()
  const compact = PRACTICE_PATHS.has(pathname)

  return (
    <nav className={`site-nav${compact ? ' is-compact' : ''}`}>
      <Link className="wordmark" to="/">Luke Markham</Link>
      <div className="nav-links">
        <Link className="nav-link" to="/">Home</Link>
        <div className="nav-dropdown">
          <button
            type="button"
            className="nav-link nav-trigger"
            aria-haspopup="menu"
          >
            About
          </button>
          <div className="nav-dropdown-menu" role="menu">
            <Link className="dropdown-link" to="/bio">
              Bio
            </Link>
            <Link className="dropdown-link" to="/credits">
              Credits
            </Link>
          </div>
        </div>
        {SHOW_SERVICES ? (
          <div className="nav-dropdown nav-services">
            <button
              type="button"
              className="nav-link nav-trigger"
              aria-haspopup="menu"
            >
              Services
            </button>
            <div className="nav-dropdown-menu" role="menu">
              {services.map((service) => (
                <Link className="dropdown-link" to={service.path} key={service.path}>
                  {service.title}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
        <div className="nav-dropdown">
          <button
            type="button"
            className="nav-link nav-trigger"
            aria-haspopup="menu"
          >
            Content
          </button>
          <div className="nav-dropdown-menu" role="menu">
            <Link className="dropdown-link" to="/video">
              Video
            </Link>
            <Link className="dropdown-link" to="/audio">
              Audio
            </Link>
          </div>
        </div>
        <div className="nav-dropdown">
          <button
            type="button"
            className="nav-link nav-trigger"
            aria-haspopup="menu"
          >
            Practice Tools
          </button>
          <div className="nav-dropdown-menu" role="menu">
            {practiceToolMenu.map((item) =>
              item.tools ? (
                <NavSubmenu label={item.label} tools={item.tools} key={item.label} />
              ) : (
                <Link className="dropdown-link" to={item.to} key={item.to}>
                  {item.label}
                </Link>
              ),
            )}
          </div>
        </div>
        <Link className="nav-link" to="/beats">Beat Store</Link>
        {hasGear ? <Link className="nav-link" to="/gear-shop">Gear Shop</Link> : null}
        <Link className="nav-link" to="/contact">Contact</Link>
        <div className="nav-dropdown is-end">
          <button
            type="button"
            className="nav-link nav-trigger"
            aria-haspopup="menu"
          >
            Extras
          </button>
          <div className="nav-dropdown-menu" role="menu">
            <Link className="dropdown-link" to="/photography">
              Photography
            </Link>
            {SHOW_BOOK_LIST ? (
              <Link className="dropdown-link" to="/book-list">
                Book List
              </Link>
            ) : null}
          </div>
        </div>
      </div>
      {compact ? null : (
        <div className="site-socials">
          {socialLinks.map((social) => (
            <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.label} title={social.label} key={social.label}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={social.icon} /></svg>
            </a>
          ))}
        </div>
      )}
      <NavPracticePin />
    </nav>
  )
}

// The saved reviews (src/data/reviews.js) plus any newer ones SoundBetter has
// (netlify/functions/soundbetter-reviews.mjs, refreshed daily), 5-star only,
// in a fresh random order on each visit. A saved review keeps its saved
// wording, which has typos fixed; the saved list alone shows until
// SoundBetter answers, or if it can't be reached.
function shuffled(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function useReviews() {
  const [all, setAll] = useState(() => shuffled(reviews.filter((review) => review.stars === 5)))
  useEffect(() => {
    let cancelled = false
    fetch('/.netlify/functions/soundbetter-reviews')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data?.reviews)) return
        const saved = new Set(reviews.map((review) => review.id))
        const fresh = data.reviews.filter((review) => !saved.has(review.id) && review.stars === 5)
        if (fresh.length === 0) return
        // Slot new ones in at random places after the first, so the review
        // already on screen doesn't change under the reader.
        setAll((current) => {
          const next = [...current]
          for (const review of fresh) {
            next.splice(1 + Math.floor(Math.random() * next.length), 0, review)
          }
          return next
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return all
}

// Home: one desktop screen, no scrolling (src/home.css). The masthead goes
// everywhere else; below it the client map, the services and the reviews.

function ReviewGallery() {
  const reviews = useReviews()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const total = reviews.length
  useEffect(() => {
    if (paused || total < 2) return undefined
    const id = window.setInterval(() => setIndex((i) => (i + 1) % total), 8000)
    return () => window.clearInterval(id)
  }, [paused, total, index])
  if (total === 0) return null
  const go = (step) => setIndex((i) => (i + step + total) % total)
  return (
    <div className="home-gallery" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <button type="button" className="home-arrow" onClick={() => go(-1)} aria-label="Previous review">←</button>
      <div className="home-slides">
        {reviews.map((review, i) => (
          <figure key={review.id} className={i === index ? 'is-on' : ''} aria-hidden={i !== index}>
            <blockquote className={review.quote.length > 220 ? 'is-long' : ''}>{review.quote}</blockquote>
            <figcaption><span className="home-stars" aria-label="5 stars">★★★★★</span> {review.source}</figcaption>
          </figure>
        ))}
      </div>
      <button type="button" className="home-arrow" onClick={() => go(1)} aria-label="Next review">→</button>
    </div>
  )
}

// The SoundBetter client map, drawn in the site's colours: a dotted world
// (src/data/worldDots.js) with a red dot per client city, bigger where there
// are more. Pins and the "has helped" line come from
// netlify/functions/soundbetter-map.mjs (?part=pins), refreshed daily; the
// dev server has no functions, so it shows this copy from 2026-12-01.
const SAVED_CLIENT_PINS = [[-74,40],[-74,40],[-74,40],[-74,40],[-74,40],[-74,40],[-74,40],[-73,40],[-73,40],[-73,40],[-73,40],[-73,40],[-73,40],[-118,34],[-118,34],[-118,34],[-118,34],[-118,34],[13,52],[13,52],[9,48],[72,19],[17,59],[144,-37],[139,35],[103,1],[0,51],[-97,35],[-95,37],[-81,36],[-46,-23],[-122,45],[-122,37],[-116,33]]
const SAVED_CLIENT_SUMMARY = 'Luke has helped 65 musicians finish 203 projects in 34 cities on SoundBetter'

function useClientPins() {
  const [data, setData] = useState({ pins: SAVED_CLIENT_PINS, summary: SAVED_CLIENT_SUMMARY })
  useEffect(() => {
    let cancelled = false
    fetch(`${SOUNDBETTER_MAP_IMAGE}?part=pins`)
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => {
        if (!cancelled && Array.isArray(json?.pins) && json.pins.length > 0) {
          setData({ pins: json.pins, summary: json.summary ?? SAVED_CLIENT_SUMMARY })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return data
}

function ClientMap() {
  const { pins, summary } = useClientPins()
  const { step, top, left, rows } = WORLD_DOTS
  const cities = new Map()
  for (const [lng, lat] of pins) {
    const key = `${lng},${lat}`
    cities.set(key, { lng, lat, count: (cities.get(key)?.count ?? 0) + 1 })
  }
  return (
    <a className="home-map" href={SOUNDBETTER_MAP_URL} target="_blank" rel="noreferrer" aria-label={summary}>
      <svg viewBox={`-1 -1 ${rows[0].length + 1} ${rows.length + 1}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {rows.map((row, y) => [...row].map((cell, x) => (cell === '1' ? <circle key={`${x}-${y}`} cx={x} cy={y} r=".32" className="home-land" /> : null)))}
        {[...cities.values()].map(({ lng, lat, count }) => {
          const x = ((lng < left ? lng + 360 : lng) - left) / step
          const y = (top - lat) / step
          const r = 0.55 + Math.sqrt(count) * 0.42
          return (
            <g key={`${lng},${lat}`}>
              <circle cx={x} cy={y} r={r * 2.4} className="home-pin-glow" />
              <circle cx={x} cy={y} r={r} className="home-pin" />
            </g>
          )
        })}
      </svg>
      <p className="home-small">{summary.replace(/ on SoundBetter$/, '')}</p>
    </a>
  )
}

const HOME_SERVICES = [
  { title: 'Session Drumming', text: 'Remote and in-person tracking, parts shaped around the song.' },
  { title: 'Production & Editing', text: 'Arrangement, editing and programming for artists and producers.' },
  { title: 'Private Lessons', text: 'Stronger time, better feel, a more musical approach to the kit.' },
  { title: 'Live Performance', text: 'Prepared, adaptable drumming for live club dates, tours, and events.' },
]

function appendScript(src) {
  return new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${src}"]`)

    if (existingScript) {
      if (existingScript.dataset.loaded === 'true') {
        resolve()
        return
      }

      existingScript.addEventListener('load', resolve, { once: true })
      existingScript.addEventListener('error', reject, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve()
    }
    script.onerror = reject

    document.body.appendChild(script)
  })
}

function ReverbShopSection() {
  useEffect(() => {
    let cancelled = false

    async function loadReverbEmbed() {
      try {
        await appendScript(JQUERY_SCRIPT_URL)
        if (!cancelled) {
          await appendScript(REVERB_EMBED_SCRIPT_URL)
        }
      } catch {
        // The direct shop link remains available if the third-party embed script fails.
      }
    }

    loadReverbEmbed()

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section id="gear-shop" className="surface-panel" style={sectionStyle}>
      <div className="reverb-shop-header">
        <h2 style={sectionHeadingStyle}>Gear Shop</h2>
      </div>

      <div className="reverb-shop-card surface-card">
        <div
          className="reverb-embed-host"
          data-reverb-embed-listings
          data-reverb-search-shop={REVERB_SHOP_SLUG}
          data-reverb-search-per-page="6"
          data-reverb-currency="USD"
        />
        <a className="text-link reverb-shop-link" href={REVERB_SHOP_URL} target="_blank" rel="noreferrer">
          Open Reverb Shop
        </a>
      </div>
    </section>
  )
}

function HomePage() {
  return (
    <div className="home-page">
      <img className="home-photo" src={homePhoto} alt="" />
      <div className="home-masthead"><SiteNav /></div>
      <ClientMap />
      <section className="home-services">
        {HOME_SERVICES.map((service) => (
          <div key={service.title}>
            <h2>{service.title}</h2>
            <p>{service.text}</p>
          </div>
        ))}
      </section>
      <section className="home-reviews">
        <ReviewGallery />
        <Link className="home-button" to="/contact">Work with Luke</Link>
      </section>
    </div>
  )
}

function PhotographyPage() {
  const [selectedShot, setSelectedShot] = useState(null)

  useEffect(() => {
    if (!selectedShot) {
      return
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setSelectedShot(null)
      }
    }

    document.body.classList.add('lightbox-open')
    window.addEventListener('keydown', closeOnEscape)

    return () => {
      document.body.classList.remove('lightbox-open')
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [selectedShot])

  return (
    <div style={{ ...pageShellStyle, maxWidth: '1280px' }}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(30px, 4vw, 44px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)', marginBottom: '28px' }}>Photography</h1>

        {photographyShots.length > 0 ? (
          <div className="photo-grid">
            {photographyShots.map((shot) => (
              <button
                key={shot.id}
                type="button"
                className="photo-card surface-card"
                onClick={() => setSelectedShot(shot)}
                aria-label={`View ${shot.alt} full size`}
              >
                <img className="photo-image" src={shot.src} alt={shot.alt} />
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state surface-card">
            <h2 style={{ ...sectionHeadingStyle, marginBottom: '8px' }}>Gallery Coming Soon</h2>
            <p style={mutedTextStyle}>
              Favorite shots will appear here once photo files are added to the site.
            </p>
          </div>
        )}

        {selectedShot ? (
          <div
            className="photo-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Expanded photo"
            onClick={() => setSelectedShot(null)}
          >
            <button
              type="button"
              className="photo-lightbox-close"
              onClick={() => setSelectedShot(null)}
              aria-label="Close expanded photo"
            >
              Close
            </button>
            <img
              className="photo-lightbox-image"
              src={selectedShot.src}
              alt={selectedShot.alt}
              onClick={(event) => event.stopPropagation()}
            />
          </div>
        ) : null}
      </section>
    </div>
  )
}

function randomInt(min, max) {
  const low = Math.ceil(min)
  const high = Math.floor(max)
  return Math.floor(Math.random() * (high - low + 1)) + low
}

// Fills are built from cells: short rudiments, and linear versions of them
// with some strokes moved to the kick. Each cell is written right-hand lead;
// the left-lead mirror is added automatically.
const FILL_CELLS = [
  { pattern: 'RL', name: 'Single strokes', weight: 1 },
  { pattern: 'RR', name: 'Double stroke', weight: 1 },
  { pattern: 'RLRR', name: 'Paradiddle', weight: 2 },
  { pattern: 'RLLR', name: 'Inverted paradiddle', weight: 1 },
  { pattern: 'RRLLR', name: 'Five-stroke roll', weight: 1 },
  { pattern: 'RLRLRR', name: 'Double paradiddle', weight: 1 },
  { pattern: 'RLRRLL', name: 'Paradiddle-diddle', weight: 1 },
  { pattern: 'K', name: 'Kick', weight: 1 },
  { pattern: 'RLK', name: 'Singles into the kick', weight: 3 },
  { pattern: 'RRK', name: 'Double into the kick', weight: 2 },
  { pattern: 'RLRLK', name: 'Singles into the kick', weight: 2 },
  { pattern: 'RLRK', name: 'Paradiddle, last stroke on the kick', weight: 3 },
  { pattern: 'RLKK', name: 'Paradiddle, double on the kick', weight: 3 },
  { pattern: 'RLLK', name: 'Inverted paradiddle, last stroke on the kick', weight: 2 },
  { pattern: 'RKKR', name: 'Inverted paradiddle, double on the kick', weight: 2 },
  { pattern: 'RRLLK', name: 'Five-stroke roll, release on the kick', weight: 2 },
  { pattern: 'RLRLKK', name: 'Double paradiddle, double on the kick', weight: 2 },
  { pattern: 'RLKKLL', name: 'Paradiddle-diddle, first double on the kick', weight: 2 },
].flatMap((cell) => {
  const mirror = cell.pattern.replace(/[RL]/g, (hand) => (hand === 'R' ? 'L' : 'R'))
  const cells = [{ ...cell, strokes: cell.pattern.split('') }]
  if (mirror !== cell.pattern) cells.push({ ...cell, pattern: mirror, strokes: mirror.split('') })
  return cells
})

// Fills written out whole rather than generated: Luke's own, and ones taken
// from other drummers. `source` is shown on the board when one comes up.
// Each is played as written (no mirror), at its rate, and lands on whichever
// resolution its own rules allow.
const SOURCED_FILLS = [
  { pattern: 'RLKKRLRLKRLKRLRL', rateId: 'sixteenth', source: 'Original' },
].map((fill) => ({ ...fill, strokes: fill.pattern.split('') }))

// When a sourced fill fits the settings, this is the chance a draw offers it
// before a generated one. History and downvotes still apply.
const SOURCED_FILL_CHANCE = 0.25

const FILL_RATES = [
  { id: 'sixteenth', label: '16ths', notesPerBeat: 4, counts: ['', 'e', '&', 'a'] },
  { id: 'triplet', label: 'Triplets', notesPerBeat: 3, counts: ['', '&', 'a'] },
]

// The resolution is the downbeat the fill lands on. A snare landing is taken
// with the right hand, so the fill is checked against that stroke too.
const FILL_RESOLUTIONS = [
  { id: 'kick', label: 'Kick', stroke: 'K' },
  { id: 'snare', label: 'Snare', stroke: 'R' },
]

function pickWeighted(items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0)
  let roll = Math.random() * total
  for (const item of items) {
    roll -= item.weight
    if (roll < 0) return item
  }
  return items[items.length - 1]
}

// No limb three times in a row, and never two kicks going into the landing.
// Fills get played two ways, so the three-in-a-row rule holds for both: once
// through into the landing stroke, and looped, where the end runs straight
// back into the start.
function isPlayableFill(strokes, resolutionStroke) {
  const withResolution = [...strokes, resolutionStroke]
  for (let index = 2; index < withResolution.length; index += 1) {
    const stroke = withResolution[index]
    if (stroke === withResolution[index - 1] && stroke === withResolution[index - 2]) return false
  }

  for (let index = 0; index < strokes.length; index += 1) {
    const stroke = strokes[index]
    const next = strokes[(index + 1) % strokes.length]
    const afterNext = strokes[(index + 2) % strokes.length]
    if (stroke === next && stroke === afterNext) return false
  }

  return !(strokes.at(-1) === 'K' && strokes.at(-2) === 'K')
}

// Recent picks from each generator are kept in this browser so a new one
// avoids repeating them, within a session and across visits.
const GENERATOR_HISTORY_LIMIT = 300

function historyKey(tool) {
  return `lm-${tool}-history`
}

function readHistory(tool) {
  try {
    const history = JSON.parse(window.localStorage.getItem(historyKey(tool)))
    return Array.isArray(history) ? history : []
  } catch {
    return []
  }
}

function rememberInHistory(tool, id) {
  try {
    const history = [id, ...readHistory(tool).filter((item) => item !== id)]
    window.localStorage.setItem(historyKey(tool), JSON.stringify(history.slice(0, GENERATOR_HISTORY_LIMIT)))
  } catch {
    // Without storage the generator still works; it just can't remember.
  }
}

// Draws until something fresh comes up. Something that hasn't come up recently
// wins outright. Small option sets can run out of fresh ones, so otherwise the
// one seen longest ago is used, and a downvoted one only if nothing else will
// do. draw() returns null when a candidate breaks the generator's rules.
function drawFresh(tool, draw, { idOf, downvoteKeyOf, downvoted, attempts = 1000 }) {
  const history = readHistory(tool)
  let fallback = null
  let fallbackAge = -1
  let lastResort = null

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate = draw()
    if (!candidate) continue
    if (downvoted.has(downvoteKeyOf(candidate))) {
      lastResort = candidate
      continue
    }

    const age = history.indexOf(idOf(candidate))
    if (age === -1) return candidate
    if (age > fallbackAge) {
      fallback = candidate
      fallbackAge = age
    }
  }

  return fallback ?? lastResort
}

function getFillId(rateId, strokes, resolutionStroke) {
  return `${rateId}:${strokes.join('')}>${resolutionStroke}`
}

// Downvoted fills are identified by sticking and landing alone: a sticking
// that sits badly under the hands is awkward at either rate.
function getFillDownvoteKey(strokes, resolutionStroke) {
  return `${strokes.join('')}>${resolutionStroke}`
}

// Random cells rarely break the rules, so drawing again until they fit is
// quick; single strokes and a lone kick can always close out the bar.
function getRandomFill(length, resolutionStroke, rateId, downvoted = new Set()) {
  const sourced = SOURCED_FILLS.filter((fill) => (
    fill.rateId === rateId && fill.strokes.length === length && isPlayableFill(fill.strokes, resolutionStroke)
  ))
  return drawFresh('fill', () => {
    if (sourced.length && Math.random() < SOURCED_FILL_CHANCE) {
      const fill = sourced[randomInt(0, sourced.length - 1)]
      return [{ pattern: fill.pattern, name: `${fill.source} fill`, strokes: fill.strokes, source: fill.source }]
    }
    const cells = []
    let remaining = length
    while (remaining > 0) {
      const cell = pickWeighted(FILL_CELLS.filter((item) => item.strokes.length <= remaining))
      cells.push(cell)
      remaining -= cell.strokes.length
    }
    return isPlayableFill(cells.flatMap((cell) => cell.strokes), resolutionStroke) ? cells : null
  }, {
    idOf: (cells) => getFillId(rateId, cells.flatMap((cell) => cell.strokes), resolutionStroke),
    downvoteKeyOf: (cells) => getFillDownvoteKey(cells.flatMap((cell) => cell.strokes), resolutionStroke),
    downvoted,
  })
}

function getDefaultMetronomeProbabilities() {
  return METRONOME_SUBDIVISIONS.reduce((probabilities, subdivision) => {
    probabilities[subdivision.id] = subdivision.defaultProbability
    return probabilities
  }, {})
}

// A saved tempo range: two tempos, low to high.
function isTempoRange(value) {
  return value.length === 2 && value.every((tempo) => Number.isFinite(tempo) && tempo >= 30 && tempo <= 300) && value[0] <= value[1]
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function clampWholeNumber(value, min, max) {
  return clamp(Math.round(Number(value)), min, max)
}

function scoreFromDifference(diff) {
  return Math.max(0, 100 - diff * 5)
}

function buildYouTubePlaylistEmbedUrl(playlistId) {
  return `https://www.youtube.com/embed?listType=playlist&list=${playlistId}&rel=0`
}

function TempoGuessrPage() {
  const [minBpm, setMinBpm] = useSetting('tempo-guessr', 'minBpm', 60)
  const [maxBpm, setMaxBpm] = useSetting('tempo-guessr', 'maxBpm', 140)
  const [bars, setBars] = useSetting('tempo-guessr', 'bars', 2)
  const [targetBpm, setTargetBpm] = useState(null)
  const [guess, setGuess] = useState('')
  const [roundActive, setRoundActive] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const isWorking = useRecentActivity()
  usePracticeLog('tempo-guessr', isPlaying || isWorking)
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const audioContextRef = useRef(null)
  const timeoutRef = useRef(null)

  const averageError = useMemo(() => {
    if (history.length === 0) return null
    const total = history.reduce((sum, item) => sum + item.diff, 0)
    return (total / history.length).toFixed(1)
  }, [history])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  async function getAudioContext() {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioContextRef.current = new AudioContextClass()
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume()
    }

    return audioContextRef.current
  }

  async function playClick(time, accented = false) {
    const ctx = await getAudioContext()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()

    oscillator.type = 'square'
    oscillator.frequency.value = accented ? 1400 : 900

    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(accented ? 0.35 : 0.22, time + 0.001)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)

    oscillator.connect(gain)
    gain.connect(ctx.destination)

    oscillator.start(time)
    oscillator.stop(time + 0.06)
  }

  async function startRound() {
    if (isPlaying) return

    const safeMin = clamp(Math.min(Number(minBpm), Number(maxBpm)), 30, 250)
    const safeMax = clamp(Math.max(Number(minBpm), Number(maxBpm)), 30, 250)
    const nextBpm = randomInt(safeMin, safeMax)
    const totalBeats = Number(bars) * 4
    const secondsPerBeat = 60 / nextBpm

    setTargetBpm(nextBpm)
    setGuess('')
    setResult(null)
    setRoundActive(true)
    setIsPlaying(true)

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    const ctx = await getAudioContext()
    const startTime = ctx.currentTime + 0.08

    for (let beat = 0; beat < totalBeats; beat += 1) {
      const time = startTime + beat * secondsPerBeat
      const accented = beat % 4 === 0
      playClick(time, accented)
    }

    timeoutRef.current = window.setTimeout(() => {
      setIsPlaying(false)
    }, (totalBeats * secondsPerBeat + 0.1) * 1000)
  }

  function submitGuess() {
    if (!roundActive || targetBpm == null) return

    const guessedValue = Math.round(Number(guess))
    if (!Number.isFinite(guessedValue) || guessedValue <= 0) return

    const diff = Math.abs(guessedValue - targetBpm)
    const nextResult = {
      target: targetBpm,
      guess: guessedValue,
      diff,
      score: scoreFromDifference(diff),
      id: Date.now(),
    }

    setResult(nextResult)
    setHistory((previous) => [nextResult, ...previous].slice(0, 10))
    setRoundActive(false)
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Tempo Guessr</h1>

        <PracticeTimer tool="tempo-guessr" busy={roundActive} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '18px', marginBottom: '24px' }}>
          <div className="control-card">
            <label className="control-label">Minimum BPM</label>
            <div className="range-value">{minBpm}</div>
            <input
              className="range-input"
              type="range"
              min="30"
              max="250"
              step="1"
              value={minBpm}
              onChange={(e) => setMinBpm(e.target.value)}
            />
          </div>

          <div className="control-card">
            <label className="control-label">Maximum BPM</label>
            <div className="range-value">{maxBpm}</div>
            <input
              className="range-input"
              type="range"
              min="30"
              max="250"
              step="1"
              value={maxBpm}
              onChange={(e) => setMaxBpm(e.target.value)}
            />
          </div>

          <div className="control-card">
            <label className="control-label">Bars of Clicks</label>
            <div className="range-value">{bars}</div>
            <input
              className="range-input"
              type="range"
              min="1"
              max="8"
              step="1"
              value={bars}
              onChange={(e) => setBars(e.target.value)}
            />
          </div>
        </div>

        <div style={{ ...buttonRowStyle, marginBottom: '24px' }}>
          <button className="primary-button" onClick={startRound} disabled={isPlaying}>
            {isPlaying ? 'Playing...' : 'Start Round'}
          </button>
        </div>

        <div className="surface-card" style={{ ...cardStyle, marginBottom: '18px' }}>
          <label className="control-label">Your BPM Guess</label>
          <div style={{ ...buttonRowStyle, marginTop: '14px' }}>
            <input
              className="control-input guess-input"
              type="number"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  submitGuess()
                }
              }}
            />
            <button className="secondary-button" onClick={submitGuess} disabled={!roundActive || isPlaying || guess === ''}>
              Submit Guess
            </button>
          </div>
        </div>

        <div className="surface-card" style={{ ...cardStyle, marginBottom: '18px' }}>
          {!result ? (
            <p style={mutedTextStyle}>
              {roundActive
                ? isPlaying
                  ? 'Listen to the clicks, then enter your guess when playback ends.'
                  : 'Playback finished. Enter your BPM guess.'
                : 'Press Start Round to begin.'}
            </p>
          ) : (
            <div className="stats-grid">
              <div>
                <div className="stat-label">Target Tempo</div>
                <div className="stat-value">{result.target} BPM</div>
              </div>
              <div>
                <div className="stat-label">Your Guess</div>
                <div className="stat-value">{result.guess} BPM</div>
              </div>
              <div>
                <div className="stat-label">Error</div>
                <div className="stat-value">{result.diff} BPM</div>
              </div>
              <div>
                <div className="stat-label">Score</div>
                <div className="stat-value">{result.score}/100</div>
              </div>
            </div>
          )}
        </div>

        <div className="surface-card" style={cardStyle}>
          <h2 style={{ ...sectionHeadingStyle, marginBottom: '8px' }}>Session Stats</h2>
          <p style={{ ...mutedTextStyle, marginBottom: '18px' }}>
            Rounds played: {history.length} • Average error: {averageError === null ? '—' : `${averageError} BPM`}
          </p>

          <div style={{ display: 'grid', gap: '12px' }}>
            {history.length === 0 ? (
              <p style={mutedTextStyle}>No rounds yet.</p>
            ) : (
              history.map((item) => (
                <div key={item.id} className="history-row">
                  <span>Guess {item.guess}</span>
                  <span>Target {item.target}</span>
                  <span>Off by {item.diff}</span>
                  <span>Score {item.score}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function playMetronomeClick(ctx, time, frequency, volume, duration = 0.045) {
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()

  oscillator.type = 'square'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(volume, time + 0.001)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)

  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(time)
  oscillator.stop(time + duration + 0.01)
}

function playSessionCompleteSound(ctx) {
  const now = ctx.currentTime + 0.04
  const notes = [523.25, 659.25, 783.99, 1046.5]

  notes.forEach((frequency, index) => {
    const time = now + index * 0.12
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()

    oscillator.type = 'triangle'
    oscillator.frequency.setValueAtTime(frequency, time)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(0.18, time + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34)

    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start(time)
    oscillator.stop(time + 0.38)
  })
}

function formatSessionTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

const EMPTY_JOURNAL_DRAFT = { satisfaction: null, focus: null, frustration: null, notes: '' }

// The journal part of the session's end, for someone logged in: 1-5 for
// satisfaction, focus and frustration (pressing the chosen number again
// clears it) and notes, all optional (src/lib/practiceJournal.js).
function SessionNotes({ draft, onChange }) {
  return (
    <div className="session-notes">
      <span className="control-label">Session Notes</span>
      {JOURNAL_RATINGS.map(({ name, label }) => (
        <div className="session-notes-rating" key={name}>
          <span className="session-notes-rating-label" id={`session-notes-${name}`}>{label}</span>
          <div className="session-notes-scale" role="radiogroup" aria-labelledby={`session-notes-${name}`}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                className="secondary-button"
                type="button"
                role="radio"
                aria-checked={draft[name] === value}
                onClick={() => onChange((current) => ({ ...current, [name]: current[name] === value ? null : value }))}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      ))}
      <textarea
        className="control-input sticking-feedback-note session-notes-text"
        rows="3"
        maxLength="4000"
        placeholder="How did it go?"
        aria-label="Session notes"
        value={draft.notes}
        onChange={(event) => {
          const notes = event.target.value
          onChange((current) => ({ ...current, notes }))
        }}
      />
    </div>
  )
}

// Every practice tool carries a session timer. This is the standalone one, for
// tools with no transport of their own; the metronome and the sticking
// generator run theirs off their Start button instead. It keeps time against
// the wall clock, so a throttled background tab still ends on time.
// Shown by every session timer when it runs out: the session is done, or
// carry on for 5 or 10 more minutes, a number of your own, or (with
// `onKeepGoing`) with no limit until the player stops it. With
// `categories`, it also asks what the session counts as, and for a category
// with `parts`, which kind of it.
function SessionCompleteDialog({ open, tool, onAddMinutes, onKeepGoing, onClose, categories, category, onCategoryChange }) {
  const dialogRef = useRef(null)
  const [customMinutes, setCustomMinutes] = useState('')
  const person = usePracticePin()
  const [journal, setJournal] = useState(EMPTY_JOURNAL_DRAFT)
  const hasJournal = Boolean(journal.notes.trim()) || JOURNAL_RATINGS.some(({ name }) => journal[name] !== null)

  // However the dialog is left, anything written goes in the journal.
  function saveJournal() {
    if (!person || !hasJournal) return
    const ratings = Object.fromEntries(JOURNAL_RATINGS.map(({ name }) => [name, journal[name]]))
    saveJournalEntry({ tool: categories ? category : tool, ratings, notes: journal.notes })
    setJournal(EMPTY_JOURNAL_DRAFT)
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function add(minutes) {
    const whole = clampWholeNumber(Number(minutes), 0, 240)
    if (whole < 1) return
    setCustomMinutes('')
    saveJournal()
    onAddMinutes(whole)
  }

  return (
    <dialog
      ref={dialogRef}
      className="sticking-feedback session-complete"
      onCancel={(event) => {
        event.preventDefault()
        saveJournal()
        onClose()
      }}
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault()
          add(customMinutes)
        }}
      >
        <h2 className="session-complete-title">Session complete</h2>
        {categories && (() => {
          const chosen = categories.find((option) => option.tool === category || option.parts?.some((part) => part.tool === category))
          const choices = (options, label, keepPart) => (
            <div className="session-complete-category" role="radiogroup" aria-label={label}>
              {options.map((option) => (
                <button
                  key={option.tool}
                  className="secondary-button"
                  type="button"
                  role="radio"
                  aria-checked={keepPart ? option === chosen : option.tool === category}
                  onClick={() => {
                    if (!(keepPart && option === chosen)) onCategoryChange(option.tool)
                  }}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )
          return (
            <>
              <span className="control-label">Count it as</span>
              {choices(categories, 'Count it as', true)}
              {chosen?.parts && choices(chosen.parts, `${chosen.label} practice`, false)}
            </>
          )
        })()}
        <span className="control-label">Keep going?</span>
        <div className="session-complete-options">
          <button className="secondary-button" type="button" onClick={() => add(5)}>+5 min</button>
          <button className="secondary-button" type="button" onClick={() => add(10)}>+10 min</button>
          {onKeepGoing ? (
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setCustomMinutes('')
                saveJournal()
                onKeepGoing()
              }}
            >
              Until I stop
            </button>
          ) : null}
        </div>
        <div className="session-complete-custom">
          <input
            className="control-input"
            type="number"
            min="1"
            max="240"
            step="1"
            placeholder="Minutes"
            aria-label="Minutes to add"
            value={customMinutes}
            onChange={(event) => setCustomMinutes(event.target.value)}
          />
          <button className="secondary-button" type="submit" disabled={!(Number(customMinutes) >= 1)}>Add</button>
        </div>
        {person ? <SessionNotes draft={journal} onChange={setJournal} /> : null}
        <div className="sticking-feedback-actions">
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              saveJournal()
              onClose()
            }}
          >
            {hasJournal ? 'Save & Done' : 'Done'}
          </button>
        </div>
      </form>
    </dialog>
  )
}

// `busy` is true while an exercise is under way (a question asked and not yet
// answered). Time running out then doesn't cut it off: the timer reads
// "Finishing" and the session ends once the exercise does.
const DEFAULT_SESSION_MINUTES = 15

// `onStart` runs when a new session is started, not on a resume or added time.
function PracticeTimer({ tool, onStart, onComplete, busy = false, defaultMinutes = DEFAULT_SESSION_MINUTES }) {
  const [minutesDraft, setMinutesDraft] = useSetting(tool, 'sessionMinutes', String(defaultMinutes))
  const [status, setStatus] = useState('idle')
  const [remaining, setRemaining] = useState(null)
  const [isCompleteOpen, setIsCompleteOpen] = useState(false)
  // After "Until I stop" the clock counts up from the session's end until
  // Finish is pressed.
  const [isOpenEnded, setIsOpenEnded] = useState(false)
  const [overtime, setOvertime] = useState(0)
  useScreenWakeLock(status === 'running' || status === 'finishing')
  const endsAtRef = useRef(null)
  const openSinceRef = useRef(null)
  const pausedMsRef = useRef(null)
  const tickRef = useRef(null)
  const audioContextRef = useRef(null)
  const onCompleteRef = useRef(onComplete)
  const busyRef = useRef(busy)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    return () => {
      window.clearInterval(tickRef.current)
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  function halt() {
    window.clearInterval(tickRef.current)
  }

  function finish() {
    halt()
    setStatus('done')
    setRemaining(0)
    if (audioContextRef.current) playSessionCompleteSound(audioContextRef.current)
    onCompleteRef.current?.()
    setIsCompleteOpen(true)
  }

  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  function run(durationMs) {
    endsAtRef.current = Date.now() + durationMs
    setStatus('running')
    setRemaining(Math.ceil(durationMs / 1000))
    window.clearInterval(tickRef.current)
    tickRef.current = window.setInterval(() => {
      const leftMs = endsAtRef.current - Date.now()
      // Past time with an exercise still going, it keeps checking until the
      // exercise is done.
      if (leftMs <= 0 && busyRef.current) {
        setStatus('finishing')
        setRemaining(0)
      } else if (leftMs <= 0) {
        finish()
      } else {
        setRemaining(Math.ceil(leftMs / 1000))
      }
    }, 250)
  }

  function runOpen(alreadyMs) {
    openSinceRef.current = Date.now() - alreadyMs
    setStatus('running')
    setOvertime(Math.floor(alreadyMs / 1000))
    window.clearInterval(tickRef.current)
    tickRef.current = window.setInterval(() => {
      setOvertime(Math.floor((Date.now() - openSinceRef.current) / 1000))
    }, 250)
  }

  // Finish on an open-ended session ends it there and then, without the
  // dialog: the player chose to stop.
  function finishOpen() {
    halt()
    setIsOpenEnded(false)
    setStatus('done')
    setRemaining(0)
    onCompleteRef.current?.()
  }

  function start() {
    // The chime at the end needs an audio context that was opened by a click.
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioContextRef.current = new AudioContextClass()
    }
    audioContextRef.current.resume()

    const minutes = clampWholeNumber(Number(minutesDraft) || defaultMinutes, 1, 240)
    setMinutesDraft(String(minutes))
    run(minutes * 60 * 1000)
    onStart?.()
  }

  function pause() {
    pausedMsRef.current = isOpenEnded ? Date.now() - openSinceRef.current : endsAtRef.current - Date.now()
    halt()
    setStatus('paused')
  }

  function reset() {
    halt()
    setIsOpenEnded(false)
    setStatus('idle')
    setRemaining(null)
  }

  return (
    <div className={`surface-card practice-timer is-${status}`}>
      <span className="control-label">Session Timer</span>
      {status === 'idle' ? (
        <div className="practice-timer-row">
          <input
            className="control-input practice-timer-input"
            type="number"
            min="1"
            max="240"
            step="1"
            value={minutesDraft}
            aria-label="Session length in minutes"
            onChange={(event) => setMinutesDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') start()
            }}
          />
          <span className="metronome-bpm">Min</span>
          <button className="secondary-button" type="button" onClick={start}>Start</button>
        </div>
      ) : (
        <>
          <div className="practice-timer-clock" aria-live="polite">
            {status === 'done'
              ? 'Session complete'
              : status === 'finishing'
                ? 'Finishing'
                : isOpenEnded ? formatOvertime(overtime) : formatSessionTime(remaining)}
          </div>
          <div className="practice-timer-row">
            {status === 'running' ? (
              <button className="secondary-button" type="button" onClick={pause}>Pause</button>
            ) : null}
            {status === 'paused' ? (
              <button
                className="secondary-button"
                type="button"
                onClick={() => (isOpenEnded ? runOpen(pausedMsRef.current) : run(pausedMsRef.current))}
              >
                Resume
              </button>
            ) : null}
            {isOpenEnded ? (
              <button className="secondary-button" type="button" onClick={finishOpen}>Finish</button>
            ) : (
              <button className="secondary-button" type="button" onClick={reset}>
                {status === 'done' ? 'New Session' : 'Reset'}
              </button>
            )}
          </div>
        </>
      )}
      <SessionCompleteDialog
        open={isCompleteOpen}
        tool={tool}
        onClose={() => setIsCompleteOpen(false)}
        onAddMinutes={(minutes) => {
          setIsCompleteOpen(false)
          run(minutes * 60 * 1000)
        }}
        onKeepGoing={() => {
          setIsCompleteOpen(false)
          setIsOpenEnded(true)
          runOpen(0)
        }}
      />
    </div>
  )
}

// A MIDI keyboard played along with the click, on the sampled piano. The notes
// under the fingers live here, so playing doesn't redraw the metronome.
// `onFirstNote` runs once, when the keyboard is first played.
function MetronomePiano({ onFirstNote }) {
  const [soundOn, setSoundOn] = useSetting('metronome', 'pianoSoundOn', true)
  const [midi, setMidi] = useState({ status: MIDI_SUPPORTED ? 'idle' : 'unsupported', devices: [], error: null })
  const [held, setHeld] = useState([])
  const liveRef = useRef({ soundOn, onFirstNote, hasPlayed: false })
  const midiRef = useRef(null)
  const pianoRef = useRef(null)
  const isMountedRef = useRef(false)

  useEffect(() => {
    liveRef.current.soundOn = soundOn
    liveRef.current.onFirstNote = onFirstNote
  })

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      midiRef.current?.close()
      pianoRef.current?.close()
      pianoRef.current = null
    }
  }, [])

  async function connectKeyboard() {
    setMidi({ status: 'connecting', devices: [], error: null })
    try {
      pianoRef.current ??= createLivePiano({ isSoundOn: () => liveRef.current.soundOn })
      const piano = pianoRef.current
      await piano.start()
      const connection = await connectMidi({
        onNote: (event) => {
          piano.note(event)
          const live = liveRef.current
          if (event.on && !live.hasPlayed) {
            live.hasPlayed = true
            live.onFirstNote()
          }
        },
        onChord: ({ held: heldNow }) => setHeld(heldNow),
        onSustain: piano.sustain,
        onDevices: (devices) => setMidi((previous) => ({ ...previous, devices })),
        onError: (error) => setMidi((previous) => ({ ...previous, error: String(error?.message ?? error) })),
      })
      // The page was left while the browser was still asking.
      if (!isMountedRef.current) {
        connection.close()
        return
      }
      midiRef.current = connection
      setMidi({ status: 'ready', devices: connection.devices, error: null })
    } catch (error) {
      setMidi({ status: 'denied', devices: [], error: String(error?.message ?? error) })
    }
  }

  return (
    <div className="metronome-piano surface-card">
      <span className="control-label">Piano</span>
      <div className="metronome-piano-row">
        {midi.status === 'unsupported' ? (
          <span className="ear-midi-note">This browser can't read MIDI. Try Chrome or Edge.</span>
        ) : midi.status === 'ready' ? (
          <>
            <span className="ear-midi-badge">{midi.devices.length > 0 ? midi.devices.join(', ') : 'Waiting for a keyboard'}</span>
            <button
              type="button"
              className={`ear-level-chip${soundOn ? ' is-active' : ''}`}
              aria-pressed={soundOn}
              title="Turn off if your keyboard makes its own sound"
              onClick={() => setSoundOn(!soundOn)}
            >
              {soundOn ? 'Sound on' : 'Sound off'}
            </button>
          </>
        ) : (
          <>
            <button className="ear-midi-connect" type="button" onClick={connectKeyboard} disabled={midi.status === 'connecting'}>
              {midi.status === 'connecting' ? 'Asking…' : 'Connect MIDI keyboard'}
            </button>
            {midi.status === 'denied' ? <span className="ear-midi-note">No keyboard: {midi.error}</span> : null}
          </>
        )}
      </div>
      {midi.status === 'ready' ? (
        <div className="metronome-piano-held">
          {held.length > 0 ? <span className="ear-midi-held">{held.map((note) => midiNoteLabel(note, 'flat')).join(' ')}</span> : null}
        </div>
      ) : null}
    </div>
  )
}

function MetronomePage() {
  const [tempo, setTempo] = useSetting('metronome', 'tempo', 120)
  const [tempoDraft, setTempoDraft] = useState(() => String(tempo))
  const [beatsPerMeasure, setBeatsPerMeasure] = useSetting('metronome', 'beatsPerMeasure', 4)
  const [downbeatProbability, setDownbeatProbability] = useSetting('metronome', 'downbeatProbability', 100)
  const [silentBarProbability, setSilentBarProbability] = useSetting('metronome', 'silentBarProbability', 0)
  const [probabilities, setProbabilities] = useSetting('metronome', 'probabilities', getDefaultMetronomeProbabilities)
  const [isPatternLocked, setIsPatternLocked] = useSetting('metronome', 'isPatternLocked', false)
  const [sessionMinutes, setSessionMinutes] = useSetting('metronome', 'sessionMinutes', DEFAULT_SESSION_MINUTES)
  const [isCompleteOpen, setIsCompleteOpen] = useState(false)
  const [remainingSessionSeconds, setRemainingSessionSeconds] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [category, setCategory] = useState('metronome')
  // After "Until I stop": the click carries on and the time counts up until
  // Finish, which asks what it counts as like a timed end does.
  const [overtimeSeconds, setOvertimeSeconds] = useState(null)
  const isOpenEnded = overtimeSeconds !== null
  const holdsPractice = isPlaying ? remainingSessionSeconds !== null || isOpenEnded : isCompleteOpen
  usePracticeLog('metronome', isPlaying, { hold: holdsPractice, background: true })
  useScreenWakeLock(isPlaying)
  const [activeTick, setActiveTick] = useState(null)
  const audioContextRef = useRef(null)
  const schedulerRef = useRef(null)
  const sessionTimeoutRef = useRef(null)
  const sessionCountdownRef = useRef(null)
  const nextTickTimeRef = useRef(0)
  const absoluteTickRef = useRef(0)
  const patternCacheRef = useRef({})
  const silentBarCacheRef = useRef({})
  const visualTimeoutsRef = useRef([])
  const settingsRef = useRef({
    tempo,
    beatsPerMeasure,
    downbeatProbability,
    silentBarProbability,
    probabilities,
    isPatternLocked,
  })

  const beatMarkers = useMemo(() => {
    return Array.from({ length: beatsPerMeasure }, (_, index) => index + 1)
  }, [beatsPerMeasure])

  useEffect(() => {
    settingsRef.current = {
      tempo: Number(tempo),
      beatsPerMeasure: Number(beatsPerMeasure),
      downbeatProbability: Number(downbeatProbability),
      silentBarProbability: Number(silentBarProbability),
      probabilities,
      isPatternLocked,
    }
  }, [beatsPerMeasure, downbeatProbability, isPatternLocked, probabilities, silentBarProbability, tempo])

  useEffect(() => {
    patternCacheRef.current = {}
    silentBarCacheRef.current = {}
  }, [beatsPerMeasure, downbeatProbability, isPatternLocked, probabilities, silentBarProbability])

  useEffect(() => {
    return () => {
      if (schedulerRef.current) {
        window.clearInterval(schedulerRef.current)
      }
      if (sessionTimeoutRef.current) {
        window.clearTimeout(sessionTimeoutRef.current)
      }
      if (sessionCountdownRef.current) {
        window.clearInterval(sessionCountdownRef.current)
      }
      visualTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId))
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  async function getAudioContext() {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioContextRef.current = new AudioContextClass()
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume()
    }

    return audioContextRef.current
  }

  function probabilityHit(key, probability) {
    const safeProbability = clamp(Number(probability), 0, 100)
    if (safeProbability >= 100) return true
    if (safeProbability <= 0) return false

    if (settingsRef.current.isPatternLocked) {
      if (patternCacheRef.current[key] === undefined) {
        patternCacheRef.current[key] = Math.random() * 100 < safeProbability
      }

      return patternCacheRef.current[key]
    }

    return Math.random() * 100 < safeProbability
  }

  function isBarSilent(barIndex) {
    const safeProbability = clamp(settingsRef.current.silentBarProbability, 0, 100)
    if (safeProbability >= 100) return true
    if (safeProbability <= 0) return false

    if (silentBarCacheRef.current[barIndex] === undefined) {
      silentBarCacheRef.current[barIndex] = Math.random() * 100 < safeProbability
    }

    return silentBarCacheRef.current[barIndex]
  }

  function flashTick(ctx, time, tickInBar) {
    const delay = Math.max(0, (time - ctx.currentTime) * 1000)
    const showTimeout = window.setTimeout(() => setActiveTick(tickInBar), delay)
    const hideTimeout = window.setTimeout(() => setActiveTick(null), delay + 90)
    visualTimeoutsRef.current.push(showTimeout, hideTimeout)
  }

  function scheduleTick(ctx, absoluteTick, time) {
    const {
      beatsPerMeasure: currentBeatsPerMeasure,
      downbeatProbability: currentDownbeatProbability,
      probabilities: currentProbabilities,
    } = settingsRef.current
    const currentTicksPerMeasure = currentBeatsPerMeasure * METRONOME_TICKS_PER_BEAT
    const tickInBar = absoluteTick % currentTicksPerMeasure
    const tickInBeat = tickInBar % METRONOME_TICKS_PER_BEAT
    const barIndex = Math.floor(absoluteTick / currentTicksPerMeasure)
    const barPositionKey = tickInBar
    let played = false

    if (isBarSilent(barIndex)) {
      return
    }

    if (tickInBar === 0 && probabilityHit(`downbeat-${barPositionKey}`, currentDownbeatProbability)) {
      playMetronomeClick(ctx, time, 1320, 0.36, 0.055)
      played = true
    }

    METRONOME_SUBDIVISIONS.forEach((subdivision) => {
      const isBeatOne = subdivision.id === 'beat' && tickInBar === 0
      if (isBeatOne || !subdivision.ticks.includes(tickInBeat)) {
        return
      }

      const hitKey = `${subdivision.id}-${barPositionKey}`
      if (probabilityHit(hitKey, currentProbabilities[subdivision.id])) {
        playMetronomeClick(ctx, time, subdivision.frequency, subdivision.volume)
        played = true
      }
    })

    if (played) {
      flashTick(ctx, time, tickInBar)
    }
  }

  function scheduler(ctx) {
    while (nextTickTimeRef.current < ctx.currentTime + METRONOME_SCHEDULE_AHEAD_SECONDS) {
      scheduleTick(ctx, absoluteTickRef.current, nextTickTimeRef.current)
      const secondsPerBeat = 60 / settingsRef.current.tempo
      nextTickTimeRef.current += secondsPerBeat / METRONOME_TICKS_PER_BEAT
      absoluteTickRef.current += 1
    }
  }

  async function startMetronome(minutes = sessionMinutes, { openEnded = false } = {}) {
    if (isPlaying) return

    const ctx = await getAudioContext()
    const sessionDurationMs = clampWholeNumber(minutes, 0, 240) * 60 * 1000
    patternCacheRef.current = {}
    silentBarCacheRef.current = {}
    absoluteTickRef.current = 0
    nextTickTimeRef.current = ctx.currentTime + 0.08
    setIsPlaying(true)

    schedulerRef.current = window.setInterval(() => scheduler(ctx), METRONOME_LOOKAHEAD_MS)

    if (sessionDurationMs > 0) {
      const sessionDurationSeconds = Math.ceil(sessionDurationMs / 1000)
      setRemainingSessionSeconds(sessionDurationSeconds)

      sessionCountdownRef.current = window.setInterval(() => {
        setRemainingSessionSeconds((currentSeconds) => {
          if (currentSeconds === null) return null
          return Math.max(0, currentSeconds - 1)
        })
      }, 1000)

      sessionTimeoutRef.current = window.setTimeout(() => {
        stopMetronome({ playCompletion: true })
      }, sessionDurationMs)
    } else if (openEnded) {
      setRemainingSessionSeconds(null)
      sessionCountdownRef.current = startWallClockCountUp(setOvertimeSeconds)
    } else {
      setRemainingSessionSeconds(null)
    }
  }

  function stopMetronome(options = {}) {
    if (schedulerRef.current) {
      window.clearInterval(schedulerRef.current)
      schedulerRef.current = null
    }

    if (sessionTimeoutRef.current) {
      window.clearTimeout(sessionTimeoutRef.current)
      sessionTimeoutRef.current = null
    }

    if (sessionCountdownRef.current) {
      window.clearInterval(sessionCountdownRef.current)
      sessionCountdownRef.current = null
    }

    visualTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId))
    visualTimeoutsRef.current = []
    setActiveTick(null)
    setRemainingSessionSeconds(null)
    setOvertimeSeconds(null)
    setIsPlaying(false)

    if (options.playCompletion && audioContextRef.current) {
      playSessionCompleteSound(audioContextRef.current)
      setIsCompleteOpen(true)
    }
    if (options.finish) setIsCompleteOpen(true)
  }

  function toggleMetronome() {
    if (isPlaying) {
      stopMetronome({ finish: isOpenEnded })
    } else {
      startMetronome()
    }
  }

  // Keep whatever is typed in the tempo field as-is. Clamping mid-keystroke would
  // rewrite "9" to "30" on the way to typing "93", making two-digit tempos
  // impossible to enter.
  function updateTempo(event) {
    const { value } = event.target
    setTempoDraft(value)

    const parsed = Number(value)
    if (value.trim() !== '' && Number.isFinite(parsed) && parsed >= 30 && parsed <= 300) {
      setTempo(parsed)
    }
  }

  // Once the field loses focus the entry is finished, so snap it into range.
  function commitTempo() {
    const parsed = Number(tempoDraft)
    const nextTempo = tempoDraft.trim() === '' || !Number.isFinite(parsed)
      ? tempo
      : clamp(parsed, 30, 300)

    setTempo(nextTempo)
    setTempoDraft(String(nextTempo))
  }

  function updateProbability(subdivisionId, value) {
    setProbabilities((currentProbabilities) => ({
      ...currentProbabilities,
      [subdivisionId]: clamp(Number(value), 0, 100),
    }))
  }

  function randomizeProbabilities() {
    setDownbeatProbability(randomInt(0, 100))
    setSilentBarProbability(randomInt(0, 100))
    setProbabilities(
      METRONOME_SUBDIVISIONS.reduce((nextProbabilities, subdivision) => {
        nextProbabilities[subdivision.id] = randomInt(0, 100)
        return nextProbabilities
      }, {}),
    )
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Metronome</h1>

        <div className="metronome-transport surface-card">
          <div className="metronome-tempo">
            <label className="control-label" htmlFor="metronome-tempo">Tempo</label>
            <input
              id="metronome-tempo"
              className="control-input metronome-tempo-input"
              type="number"
              min="30"
              max="300"
              value={tempoDraft}
              onChange={updateTempo}
              onBlur={commitTempo}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.currentTarget.blur()
                }
              }}
            />
            <span className="metronome-bpm">BPM</span>
          </div>

          <div className="metronome-session">
            <label className="control-label" htmlFor="metronome-session-minutes">Timed Session</label>
            <input
              id="metronome-session-minutes"
              className="control-input metronome-session-input"
              type="number"
              min="0"
              max="240"
              step="1"
              value={sessionMinutes}
              onChange={(event) => setSessionMinutes(clampWholeNumber(event.target.value, 0, 240))}
              disabled={isPlaying}
            />
            <span className="metronome-bpm">
              {isOpenEnded
                ? formatOvertime(overtimeSeconds)
                : remainingSessionSeconds === null ? 'Min' : formatSessionTime(remainingSessionSeconds)}
            </span>
          </div>

          <button className="primary-button" type="button" onClick={toggleMetronome}>
            {isOpenEnded ? 'Finish' : isPlaying ? 'Stop' : 'Start'}
          </button>
        </div>

        <div className="metronome-beat-strip" aria-label="Current measure">
          {beatMarkers.map((beat) => {
            const isActive = activeTick != null && Math.floor(activeTick / METRONOME_TICKS_PER_BEAT) === beat - 1
            return (
              <div className={`metronome-beat${isActive ? ' is-active' : ''}`} key={beat}>
                {beat}
                <span>{beat === 1 ? 'Downbeat' : 'Beat'}</span>
              </div>
            )
          })}
        </div>

        {/* Once the keyboard is played, the end of a timed session offers Keys
            first; it can still be changed there. */}
        <MetronomePiano onFirstNote={() => setCategory('metronome-keys')} />

        <div className="metronome-control-grid">
          <div className="control-card">
            <label className="control-label" htmlFor="metronome-beats">Beats Per Measure</label>
            <div className="range-value">{beatsPerMeasure}</div>
            <input
              id="metronome-beats"
              className="range-input"
              type="range"
              min="2"
              max="12"
              step="1"
              value={beatsPerMeasure}
              onChange={(event) => setBeatsPerMeasure(Number(event.target.value))}
            />
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="metronome-downbeat">Downbeat Probability</label>
            <div className="probability-value">
              <input
                className="control-input probability-input"
                type="number"
                min="0"
                max="100"
                step="1"
                value={downbeatProbability}
                onChange={(event) => setDownbeatProbability(clamp(Number(event.target.value), 0, 100))}
                aria-label="Downbeat probability percent"
              />
              <span>%</span>
            </div>
            <input
              id="metronome-downbeat"
              className="range-input"
              type="range"
              min="0"
              max="100"
              step="5"
              value={downbeatProbability}
              onChange={(event) => setDownbeatProbability(clamp(Number(event.target.value), 0, 100))}
            />
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="metronome-silent-bars">Silent Bar Probability</label>
            <div className="probability-value">
              <input
                className="control-input probability-input"
                type="number"
                min="0"
                max="100"
                step="1"
                value={silentBarProbability}
                onChange={(event) => setSilentBarProbability(clamp(Number(event.target.value), 0, 100))}
                aria-label="Silent bar probability percent"
              />
              <span>%</span>
            </div>
            <input
              id="metronome-silent-bars"
              className="range-input"
              type="range"
              min="0"
              max="100"
              step="5"
              value={silentBarProbability}
              onChange={(event) => setSilentBarProbability(clamp(Number(event.target.value), 0, 100))}
            />
          </div>
        </div>

        <div className="metronome-repeat-row surface-card">
          <label className="toggle-control">
            <input
              type="checkbox"
              checked={isPatternLocked}
              onChange={(event) => setIsPatternLocked(event.target.checked)}
            />
            <span>Lock Pattern</span>
          </label>
          <button className="secondary-button" type="button" onClick={randomizeProbabilities}>
            Randomize
          </button>
        </div>

        <div className="metronome-subdivision-grid">
          {METRONOME_SUBDIVISIONS.map((subdivision) => (
            <div className="control-card metronome-subdivision-card" key={subdivision.id}>
              <div>
                <label className="control-label" htmlFor={`metronome-${subdivision.id}`}>
                  {subdivision.label}
                </label>
                <p className="metronome-subdivision-note">{subdivision.description}</p>
              </div>
              <div className="probability-value">
                <input
                  className="control-input probability-input"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={probabilities[subdivision.id]}
                  onChange={(event) => updateProbability(subdivision.id, event.target.value)}
                  aria-label={`${subdivision.label} probability percent`}
                />
                <span>%</span>
              </div>
              <input
                id={`metronome-${subdivision.id}`}
                className="range-input"
                type="range"
                min="0"
                max="100"
                step="5"
                value={probabilities[subdivision.id]}
                onChange={(event) => updateProbability(subdivision.id, event.target.value)}
              />
            </div>
          ))}
        </div>

        <p className="twofive-credit">
          Piano: Salamander Grand Piano by Alexander Holm, used under{' '}
          <a className="text-link" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>.
        </p>
      </section>
      <SessionCompleteDialog
        open={isCompleteOpen}
        onClose={() => {
          setIsCompleteOpen(false)
          releaseHeldPractice('metronome', category)
        }}
        onAddMinutes={(minutes) => {
          setIsCompleteOpen(false)
          startMetronome(minutes)
        }}
        onKeepGoing={() => {
          setIsCompleteOpen(false)
          startMetronome(0, { openEnded: true })
        }}
        categories={METRONOME_CATEGORIES}
        category={category}
        onCategoryChange={setCategory}
      />
    </div>
  )
}

const PRACTICE_ROTATION_OPTIONS = [
  { seconds: 0, label: 'Never' },
  { seconds: 30, label: 'Every 30 sec' },
  { seconds: 60, label: 'Every 1 min' },
  { seconds: 120, label: 'Every 2 min' },
  { seconds: 180, label: 'Every 3 min' },
  { seconds: 300, label: 'Every 5 min' },
]

// A rotation of -1 brings in a new item every time the cycle comes around.
const PRACTICE_EVERY_CYCLE = -1

const PRACTICE_TEMPO_LIMITS = { min: 40, max: 240 }
const FILL_DEFAULT_TEMPO_RANGE = [90, 150]
const RUDIMENTS_DEFAULT_TEMPO_RANGE = [60, 120]
const PRACTICE_CHIME_SECONDS = 0.7
const PRACTICE_REVEAL_MS = 1500

// The standard count-off for every practice tool, played on the tool's own
// click before time starts: a bar of half notes ("one, two"), then a bar of
// quarters. Beat indexes 0–7; returns the count to show, or null for the
// silent beats between the half notes.
const COUNT_OFF_BEATS = 8

function countOffCount(beatIndex) {
  if (beatIndex >= 4) return String(beatIndex - 3)
  return beatIndex % 2 === 0 ? String(beatIndex / 2 + 1) : null
}

// Each generator's votes go to its own store: see netlify/lib/practiceFeedback.mjs.
function feedbackUrl(tool) {
  return `/.netlify/functions/practice-feedback?tool=${tool}`
}

function outboxKey(tool) {
  return `lm-${tool}-feedback-outbox`
}

function downvotesKey(tool) {
  return `lm-${tool}-downvotes`
}

const FILL_FEEDBACK_TAGS = [
  'Awkward hand motion',
  'Awkward kick placement',
  'Weak lead-in to the landing',
  "Doesn't loop smoothly",
  'Too many kicks',
  'Too few kicks',
  'Breaks a rule',
  'Not musical',
]

const STICKING_FEEDBACK_TAGS = [
  'Awkward hand motion',
  "Doesn't loop smoothly",
  'Too repetitive',
  'Accents feel wrong',
  'Too easy',
  'Too hard',
  'Not musical',
]

const SET_UP_FEEDBACK_TAGS = [
  'Engraving',
  'Figure hard to read',
  'Rhythm cues too busy',
  'Fill too short',
  'Fill too long',
  'Hit in an odd place',
  'Band sound off the beat',
  'Too easy',
  'Too hard',
]

const EAR_TRAINER_FEEDBACK_TAGS = [
  'Graded wrong',
  "Chord doesn't sound like its name",
  'Voicing unclear',
  'Bass line off',
  'Instrument sounds bad',
  'Chords buried in the mix',
  'Too fast',
  'Too easy',
  'Too hard',
]

const CHORD_PROGRESSION_FEEDBACK_TAGS = [
  'Wrong chord in the progression',
  'Chord symbol spelled wrong',
  'Right voicing not accepted',
  'Wrong voicing accepted',
  'Hint named the wrong chord',
  'Progression name off',
  'Piano sounds off',
  'Too easy',
  'Too hard',
]

const INDEPENDENCE_FEEDBACK_TAGS = [
  'Too easy',
  'Too hard',
  'Awkward limb combination',
  'Not musical',
  'Notation hard to read',
  'Takes too long to come around',
  'Wrong feel',
]

function readStoredList(key) {
  try {
    const list = JSON.parse(window.localStorage.getItem(key))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeStoredList(key, list) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Storage can be unavailable; the feedback still goes out if the network is up.
  }
}

// Fills were called stickings until the hands-only Sticking Generator took
// the name, so this browser's fill history, downvotes and unsent votes move
// over to the fill keys once, before the new generator can read them.
try {
  if (!window.localStorage.getItem('lm-fill-keys-migrated')) {
    ;['history', 'downvotes', 'feedback-outbox'].forEach((name) => {
      const value = window.localStorage.getItem(`lm-sticking-${name}`)
      if (value !== null) window.localStorage.setItem(`lm-fill-${name}`, value)
      window.localStorage.removeItem(`lm-sticking-${name}`)
    })
    window.localStorage.setItem('lm-fill-keys-migrated', '1')
  }
} catch {
  // No storage, nothing to move.
}

// Votes queue here first and are sent from the queue, so a vote cast with no
// connection (or with the dev server down) goes out on the next try.
const flushingOutboxes = new Set()

async function flushFeedbackOutbox(tool) {
  if (flushingOutboxes.has(tool)) return
  flushingOutboxes.add(tool)

  try {
    for (const entry of readStoredList(outboxKey(tool))) {
      let response
      try {
        response = await fetch(feedbackUrl(tool), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        })
      } catch {
        return
      }

      // A 4xx will never succeed, so drop it rather than retrying forever.
      if (!response.ok && response.status >= 500) return
      writeStoredList(outboxKey(tool), readStoredList(outboxKey(tool)).filter((item) => item.queuedAt !== entry.queuedAt))
    }
  } finally {
    flushingOutboxes.delete(tool)
  }
}

function sendFeedback(tool, entry) {
  writeStoredList(outboxKey(tool), [...readStoredList(outboxKey(tool)), { ...entry, pin: readPracticePin()?.pin, queuedAt: Date.now() }])
  flushFeedbackOutbox(tool)
}

// Only Luke votes (the endpoint checks his PIN too), so the vote buttons show
// only while his practice PIN is entered.
function useCanVote() {
  return usePracticePin()?.name === 'Luke Markham'
}

function rememberDownvote(tool, key) {
  writeStoredList(downvotesKey(tool), [...new Set([...readStoredList(downvotesKey(tool)), key])])
}

// Downvotes from this browser straight away, and everyone's once the feedback
// store answers, so a bad pick stays gone on both machines. Also sends any
// votes still queued from last time.
function useDownvotes(tool, keyOfEntry) {
  const [initial] = useState(() => new Set(readStoredList(downvotesKey(tool))))
  const downvotedRef = useRef(initial)
  const keyOfEntryRef = useRef(keyOfEntry)

  useEffect(() => {
    flushFeedbackOutbox(tool)
    fetch(feedbackUrl(tool))
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        data?.entries
          ?.filter((entry) => entry.vote === 'down')
          .forEach((entry) => downvotedRef.current.add(keyOfEntryRef.current(entry)))
      })
      .catch(() => {})
  }, [tool])

  return downvotedRef
}

function playFillChangeChime(ctx, time) {
  ;[[1318.51, 0], [987.77, 0.16]].forEach(([frequency, offset]) => {
    const start = time + offset
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.22, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9)

    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.95)
  })
}

// A pared-back metronome for the generator pages: a 4/4 click with beat one
// accented and a session countdown, at the tempo the current fill (or
// sticking, or exercise) picked. When the interval for a new one runs out,
// the click stops at the end of the current cycle for a chime, the new one is
// revealed, and the standard count-off (see countOffCount) brings the click
// back. When the session's time is up, the current cycle (the whole piece,
// on Sight Reading) plays to its end before the completion sound. The page
// can also pause it (while a downvote is explained) and resume it, with or
// without a new one.
// onBeat(ctx, time, beatInCycle, beatSeconds), if given, is called for each
// beat of time (not the count-off) as it is scheduled, so a page can play
// along with the click.
function PracticeSession({
  itemName,
  practiceTool,
  tempo,
  cycleBars = 1,
  onNewItem,
  onBeat,
  manualFillCount,
  controlRef,
  rotationOptions = PRACTICE_ROTATION_OPTIONS,
  defaultRotation = 60,
  click = true,
  onRunningChange,
}) {
  const [sessionMinutes, setSessionMinutes] = useSetting(practiceTool, 'sessionMinutes', DEFAULT_SESSION_MINUTES)
  const [isCompleteOpen, setIsCompleteOpen] = useState(false)
  const [rotationSeconds, setRotationSeconds] = useSetting(practiceTool, 'rotationSeconds', defaultRotation,
    (value) => rotationOptions.some((option) => option.seconds === value))
  const [isPlaying, setIsPlaying] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  usePracticeLog(practiceTool, isPlaying && !isPaused, { background: true })
  useScreenWakeLock(isPlaying)
  const [activeBeat, setActiveBeat] = useState(null)
  const [banner, setBanner] = useState(null)
  const [clock, setClock] = useState({ session: null, nextFill: null })
  const audioContextRef = useRef(null)
  const schedulerRef = useRef(null)
  const clockRef = useRef(null)
  const visualTimeoutsRef = useRef([])
  const runRef = useRef(null)
  const tempoRef = useRef(tempo)
  const onNewFillRef = useRef(onNewItem)
  const onBeatRef = useRef(onBeat)
  const clickRef = useRef(click)
  const onRunningChangeRef = useRef(onRunningChange)
  const cycleBarsRef = useRef(cycleBars)
  const itemTitle = itemName[0].toUpperCase() + itemName.slice(1)

  useEffect(() => {
    tempoRef.current = tempo
  }, [tempo])

  useEffect(() => {
    onNewFillRef.current = onNewItem
  }, [onNewItem])

  useEffect(() => {
    onBeatRef.current = onBeat
  }, [onBeat])

  useEffect(() => {
    clickRef.current = click
  }, [click])

  useEffect(() => {
    onRunningChangeRef.current = onRunningChange
  }, [onRunningChange])

  useEffect(() => {
    cycleBarsRef.current = cycleBars
  }, [cycleBars])

  // Picking a fill by hand restarts the wait for the next automatic one, so
  // it gets the full interval too.
  useEffect(() => {
    const run = runRef.current
    if (run && !run.paused && run.rotationSeconds > 0 && run.nextFillAt !== null) {
      run.nextFillAt = audioContextRef.current.currentTime + run.rotationSeconds
    }
  }, [manualFillCount])

  useEffect(() => {
    const visualTimeouts = visualTimeoutsRef.current
    return () => {
      window.clearInterval(schedulerRef.current)
      window.clearInterval(clockRef.current)
      visualTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId))
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  async function getAudioContext() {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioContextRef.current = new AudioContextClass()
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume()
    }

    return audioContextRef.current
  }

  function atAudioTime(ctx, time, callback) {
    const delay = Math.max(0, (time - ctx.currentTime) * 1000)
    visualTimeoutsRef.current.push(window.setTimeout(callback, delay))
  }

  function clearVisualTimeouts() {
    visualTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId))
    visualTimeoutsRef.current = []
  }

  function scheduler(ctx) {
    const run = runRef.current

    while (run.nextBeatTime < ctx.currentTime + METRONOME_SCHEDULE_AHEAD_SECONDS) {
      const time = run.nextBeatTime
      if (run.finishAt !== null) return

      const beatInBar = run.beatIndex % 4
      const isCountIn = run.beatIndex < COUNT_OFF_BEATS
      const count = isCountIn ? countOffCount(run.beatIndex) : null
      const isCycleStart = (run.beatIndex - COUNT_OFF_BEATS) % (4 * cycleBarsRef.current) === 0

      // Time's up: finish at the end of the cycle being played, or straight
      // away in a count-off, before anything new starts. Nor does a new one
      // start if time would run out during its chime.
      const changeGap = isCountIn ? 0 : PRACTICE_CHIME_SECONDS + PRACTICE_REVEAL_MS / 1000 + 0.3
      if (run.sessionEndsAt !== null && time + changeGap >= run.sessionEndsAt && (isCountIn || isCycleStart)) {
        run.finishAt = time
        return
      }

      // The interval starts counting once the count-off is over.
      if (run.beatIndex === COUNT_OFF_BEATS && run.rotationSeconds > 0) {
        run.nextFillAt = time + run.rotationSeconds
      }
      if (run.beatIndex === COUNT_OFF_BEATS && run.rotationSeconds === PRACTICE_EVERY_CYCLE) {
        run.nextFillAt = time + 0.001
      }

      // Changes wait for the end of the cycle, so a figure that takes a few
      // bars to come around gets played through.
      if (!isCountIn && isCycleStart && run.nextFillAt !== null && time >= run.nextFillAt) {
        changeFill(ctx, time)
        continue
      }

      if (!isCountIn) {
        const beatSeconds = 60 / tempoRef.current
        onBeatRef.current?.(ctx, time, (run.beatIndex - COUNT_OFF_BEATS) % (4 * cycleBarsRef.current), beatSeconds)
      }
      if (!isCountIn || count !== null) {
        // The count-off always clicks; time only if the page wants it.
        if (isCountIn || clickRef.current) {
          playMetronomeClick(ctx, time, beatInBar === 0 ? 1320 : 920, beatInBar === 0 ? 0.36 : 0.26)
        }
        atAudioTime(ctx, time, () => {
          setActiveBeat(beatInBar)
          setBanner(count)
        })
        atAudioTime(ctx, time + 0.09, () => setActiveBeat(null))
      }

      run.nextBeatTime += 60 / tempoRef.current
      run.beatIndex += 1
    }
  }

  // Rather than stopping the scheduler, push the next beat back past the chime
  // and the reveal and start a fresh count-off from there.
  function changeFill(ctx, time) {
    const run = runRef.current
    const resumeAt = time + PRACTICE_CHIME_SECONDS + PRACTICE_REVEAL_MS / 1000 + 0.3

    run.nextFillAt = null
    run.nextBeatTime = resumeAt
    run.beatIndex = 0
    playFillChangeChime(ctx, time)
    atAudioTime(ctx, time, () => setBanner(`New ${itemName}`))
    atAudioTime(ctx, time + PRACTICE_CHIME_SECONDS, () => onNewFillRef.current())
  }

  function updateClock(ctx) {
    const run = runRef.current
    const now = ctx.currentTime

    if (run.finishAt !== null && now >= run.finishAt) {
      stop({ playCompletion: true })
      return
    }

    setClock({
      session: run.sessionEndsAt === null ? null : Math.max(0, Math.ceil(run.sessionEndsAt - now)),
      finishing: run.sessionEndsAt !== null && now >= run.sessionEndsAt,
      overtime: run.openSince === null ? null : Math.max(0, Math.floor(now - run.openSince)),
      nextFill: run.nextFillAt === null ? null : Math.max(0, Math.ceil(run.nextFillAt - now)),
    })
  }

  function runFrom(ctx) {
    window.clearInterval(schedulerRef.current)
    window.clearInterval(clockRef.current)
    updateClock(ctx)
    schedulerRef.current = window.setInterval(() => scheduler(ctx), METRONOME_LOOKAHEAD_MS)
    clockRef.current = window.setInterval(() => updateClock(ctx), 200)
  }

  // `openEnded` is "Until I stop" on the session's end: no limit, and the
  // readout counts the extra time up from there.
  async function start(minutes = sessionMinutes, { openEnded = false } = {}) {
    const ctx = await getAudioContext()
    const startsAt = ctx.currentTime + 0.08
    const sessionSeconds = clampWholeNumber(minutes, 0, 240) * 60

    runRef.current = {
      nextBeatTime: startsAt,
      beatIndex: 0,
      rotationSeconds,
      openSince: openEnded ? ctx.currentTime : null,
      sessionEndsAt: sessionSeconds > 0 ? startsAt + sessionSeconds : null,
      finishAt: null,
      nextFillAt: null,
      paused: null,
    }
    setIsPlaying(true)
    runFrom(ctx)
    onRunningChangeRef.current?.(true)
  }

  // Holds the click and the session clock where they are. Anything already
  // queued (a pending new fill included) is dropped; resume sorts out the fill.
  function pause() {
    const run = runRef.current
    const ctx = audioContextRef.current
    if (!run || run.paused) return

    window.clearInterval(schedulerRef.current)
    window.clearInterval(clockRef.current)
    clearVisualTimeouts()
    run.paused = {
      sessionLeft: run.sessionEndsAt === null ? null : Math.max(0, run.sessionEndsAt - ctx.currentTime),
      overtime: run.openSince === null ? null : ctx.currentTime - run.openSince,
    }
    run.finishAt = null
    setActiveBeat(null)
    setBanner('Paused')
    setIsPaused(true)
  }

  // `newFill` asks the session for the new item; `fresh` means the page has
  // already put one up. Either way it gets the reveal and a fresh count-off.
  function resume({ newFill = false, fresh = false } = {}) {
    const run = runRef.current
    const ctx = audioContextRef.current
    if (!run || !run.paused) {
      if (newFill) onNewFillRef.current()
      return
    }

    const now = ctx.currentTime
    const startsAt = now + (newFill || fresh ? PRACTICE_REVEAL_MS / 1000 : 0) + 0.3
    if (newFill || fresh) {
      setBanner(`New ${itemName}`)
      if (newFill) onNewFillRef.current()
    } else {
      setBanner(null)
    }

    run.sessionEndsAt = run.paused.sessionLeft === null ? null : now + run.paused.sessionLeft
    run.openSince = run.paused.overtime === null ? null : now - run.paused.overtime
    run.nextBeatTime = startsAt
    run.beatIndex = 0
    run.nextFillAt = null
    run.paused = null
    setIsPaused(false)
    runFrom(ctx)
  }

  function stop(options = {}) {
    window.clearInterval(schedulerRef.current)
    window.clearInterval(clockRef.current)
    clearVisualTimeouts()
    runRef.current = null
    setIsPaused(false)
    setActiveBeat(null)
    setBanner(null)
    setClock({ session: null, nextFill: null, overtime: null })
    setIsPlaying(false)
    onRunningChangeRef.current?.(false)

    if (options.playCompletion && audioContextRef.current) {
      playSessionCompleteSound(audioContextRef.current)
      setIsCompleteOpen(true)
    }
  }

  // More time after the session ends: a fresh one, counted off as at the
  // start, the page's last item having been played through.
  function addMinutes(minutes) {
    setIsCompleteOpen(false)
    onNewFillRef.current()
    start(minutes)
  }

  function keepGoing() {
    setIsCompleteOpen(false)
    onNewFillRef.current()
    start(0, { openEnded: true })
  }

  // A new item put up by hand mid-session: everything queued is dropped and
  // the new one starts from its top after a fresh count-off, never from
  // wherever the old one had got to. Does nothing when no session is running.
  function restart() {
    if (!runRef.current) return
    pause()
    resume({ fresh: true })
  }

  // The page drives pause and resume around a downvote.
  useEffect(() => {
    if (!controlRef) return undefined
    controlRef.current = { pause, resume, restart }
    return () => {
      controlRef.current = null
    }
  })

  const isCountOffBanner = banner !== null && /^[1-4]$/.test(banner)

  return (
    <div className="sticking-session surface-card">
      <div className="sticking-session-controls">
        <div className="sticking-session-field">
          <label className="control-label" htmlFor="sticking-session-minutes">Session</label>
          <div className="sticking-session-input-row">
            <input
              id="sticking-session-minutes"
              className="control-input"
              type="number"
              min="0"
              max="240"
              step="1"
              value={sessionMinutes}
              disabled={isPlaying}
              onChange={(event) => setSessionMinutes(clampWholeNumber(event.target.value, 0, 240))}
            />
            <span className="metronome-bpm">Min</span>
          </div>
        </div>

        <div className="sticking-session-field">
          <label className="control-label" htmlFor="sticking-rotation">New {itemTitle}</label>
          <select
            id="sticking-rotation"
            className="control-input ear-select"
            value={rotationSeconds}
            disabled={isPlaying}
            onChange={(event) => setRotationSeconds(Number(event.target.value))}
          >
            {rotationOptions.map((option) => (
              <option key={option.seconds} value={option.seconds}>{option.label}</option>
            ))}
          </select>
        </div>

        <button className="primary-button" type="button" onClick={() => (isPlaying ? stop() : start())}>
          {isPlaying ? (clock.overtime != null ? 'Finish' : 'Stop') : 'Start Session'}
        </button>
      </div>

      <div className="sticking-session-status">
        <div className={`sticking-session-banner${banner ? ' is-visible' : ''}`} aria-live="polite">
          {isCountOffBanner ? <span className="stat-label">Count-off</span> : null}
          <span key={banner}>{banner}</span>
        </div>
        <div className="sticking-session-beats" aria-hidden="true">
          {[0, 1, 2, 3].map((beat) => (
            <span
              key={beat}
              className={`sticking-session-beat${beat === 0 ? ' is-downbeat' : ''}${activeBeat === beat ? ' is-active' : ''}`}
            />
          ))}
        </div>
        <div className="sticking-session-readout">
          <span>
            <span className="stat-label">Tempo</span>
            {tempo}
          </span>
          <span>
            <span className="stat-label">Session</span>
            {clock.finishing
              ? 'Finishing'
              : clock.overtime != null
                ? formatOvertime(clock.overtime)
                : clock.session !== null
                ? formatSessionTime(clock.session)
                : sessionMinutes > 0 ? formatSessionTime(sessionMinutes * 60) : 'Open'}
          </span>
          <span>
            <span className="stat-label">Next {itemTitle}</span>
            {rotationSeconds === PRACTICE_EVERY_CYCLE
              ? 'Each time'
              : clock.nextFill !== null
                ? formatSessionTime(clock.nextFill)
                : rotationSeconds > 0 ? formatSessionTime(rotationSeconds) : 'Off'}
          </span>
        </div>
      </div>
      <SessionCompleteDialog
        open={isCompleteOpen}
        tool={practiceTool}
        onClose={() => setIsCompleteOpen(false)}
        onAddMinutes={addMinutes}
        onKeepGoing={keepGoing}
      />
    </div>
  )
}

// Two thumbs over one track. Each input only takes pointer events on its own
// thumb, so either end can be dragged wherever the other one sits.
function TempoRangeSlider({ id, value, onChange }) {
  const [low, high] = value
  const span = PRACTICE_TEMPO_LIMITS.max - PRACTICE_TEMPO_LIMITS.min
  const lowPercent = ((low - PRACTICE_TEMPO_LIMITS.min) / span) * 100
  const highPercent = ((high - PRACTICE_TEMPO_LIMITS.min) / span) * 100

  return (
    <div className="dual-range" style={{ '--range-low': `${lowPercent}%`, '--range-high': `${highPercent}%` }}>
      <input
        id={id}
        className="dual-range-input"
        type="range"
        min={PRACTICE_TEMPO_LIMITS.min}
        max={PRACTICE_TEMPO_LIMITS.max}
        step="1"
        value={low}
        aria-label="Slowest tempo"
        onChange={(event) => onChange([Math.min(Number(event.target.value), high), high])}
      />
      <input
        className="dual-range-input"
        type="range"
        min={PRACTICE_TEMPO_LIMITS.min}
        max={PRACTICE_TEMPO_LIMITS.max}
        step="1"
        value={high}
        aria-label="Fastest tempo"
        onChange={(event) => onChange([low, Math.max(Number(event.target.value), low)])}
      />
    </div>
  )
}

function GeneratorFeedbackDialog({ open, summary, tags: tagOptions, submitLabel, onSubmit, onCancel }) {
  const dialogRef = useRef(null)
  const noteRef = useRef(null)
  const [tags, setTags] = useState([])
  const [note, setNote] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) {
      dialog.showModal()
      noteRef.current.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  function finish(callback) {
    callback({ tags, note })
    setTags([])
    setNote('')
  }

  function toggleTag(tag) {
    setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))
  }

  return (
    <dialog
      ref={dialogRef}
      className="sticking-feedback"
      onCancel={(event) => {
        event.preventDefault()
        finish(onCancel)
      }}
    >
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault()
          finish(onSubmit)
        }}
      >
        <span className="control-label">What's off about this one?</span>
        <div className="sticking-line sticking-feedback-sticking">{summary}</div>

        <div className="sticking-feedback-tags">
          {tagOptions.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`ear-level-chip${tags.includes(tag) ? ' is-active' : ''}`}
              aria-pressed={tags.includes(tag)}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <textarea
          ref={noteRef}
          className="control-input sticking-feedback-note"
          rows="3"
          maxLength="2000"
          placeholder="Anything else? (optional)"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              finish(onSubmit)
            }
          }}
        />

        <div className="sticking-feedback-actions">
          <button className="secondary-button" type="button" onClick={() => finish(onCancel)}>
            Cancel
          </button>
          <button className="primary-button" type="submit">
            {submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}

// The fill as notation, sticking underneath. Falls back to the sticking as
// text until (or unless) VexFlow loads.
function FillNotation({ steps, notesPerBeat, beats, landing }) {
  const hostRef = useRef(null)
  const [vexflow, setVexflow] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadVexFlow()
      .then((module) => {
        if (!cancelled) setVexflow(module)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!vexflow || !host) return
    const style = getComputedStyle(host)
    const token = (name) => style.getPropertyValue(name).trim()

    renderFillNotation(host, vexflow, {
      steps,
      notesPerBeat,
      beats,
      landing,
      colors: {
        ink: token('--text'),
        muted: token('--text-muted'),
        hand: token('--text'),
        kick: token('--accent-warm'),
      },
      font: style.fontFamily,
    })
  }, [vexflow, steps, notesPerBeat, beats, landing])

  if (failed) {
    return <div className="sticking-line fill-notation-fallback">{steps.map((step) => step.stroke).join(' ')}</div>
  }

  return <div ref={hostRef} className="fill-notation" role="img" aria-label={`Fill: ${steps.map((step) => step.stroke).join(' ')}, landing on the ${landing.label.toLowerCase()}`} />
}

function ThumbIcon({ down = false }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {down ? (
        <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
      ) : (
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
      )}
    </svg>
  )
}

function FillGeneratorPage() {
  const [rateId, setRateId] = useSetting('fill', 'rateId', 'sixteenth', (id) => FILL_RATES.some((item) => item.id === id))
  const [resolutionId, setResolutionId] = useSetting('fill', 'resolutionId', 'kick', (id) => FILL_RESOLUTIONS.some((item) => item.id === id))
  const [beats, setBeats] = useSetting('fill', 'beats', 2, (value) => Number.isInteger(value) && value >= 1 && value <= 4)
  const [tempoRange, setTempoRange] = useSetting('fill', 'tempoRange', FILL_DEFAULT_TEMPO_RANGE, isTempoRange)
  const rate = FILL_RATES.find((item) => item.id === rateId)
  const resolution = FILL_RESOLUTIONS.find((item) => item.id === resolutionId)
  const downvotedRef = useDownvotes('fill', (entry) => `${entry.strokes}>${entry.resolution}`)
  const [fill, setFill] = useState(() => ({
    cells: getRandomFill(beats * rate.notesPerBeat, resolution.stroke, rateId, new Set(readStoredList(downvotesKey('fill')))),
    tempo: randomInt(...FILL_DEFAULT_TEMPO_RANGE),
  }))
  const [manualFillCount, setManualFillCount] = useState(0)
  const [reveal, setReveal] = useState(null)
  const [upvoted, setUpvoted] = useState(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
  const canVote = useCanVote()
  const revealTimerRef = useRef(null)
  const sessionControlRef = useRef(null)
  const { cells } = fill
  const source = cells.find((cell) => cell.source)?.source ?? null
  const strokes = useMemo(() => cells.flatMap((cell) => cell.strokes), [cells])

  useEffect(() => {
    rememberInHistory('fill', getFillId(rateId, strokes, resolution.stroke))
  }, [strokes, rateId, resolution])

  useEffect(() => () => window.clearInterval(revealTimerRef.current), [])

  // Counted where the fill sits in the bar: it ends the bar, so a two-beat
  // fill runs "3 e & a 4 e & a".
  const notationSteps = useMemo(() => {
    const firstBeat = 4 - strokes.length / rate.notesPerBeat + 1
    return strokes.map((stroke, index) => {
      const offset = index % rate.notesPerBeat
      const isScrambling = reveal !== null && index >= reveal.settled
      return {
        stroke: isScrambling ? reveal.noise[index] : stroke,
        count: offset === 0 ? String(firstBeat + index / rate.notesPerBeat) : rate.counts[offset],
        isScrambling,
      }
    })
  }, [strokes, rate, reveal])

  function generate(next = {}) {
    const nextRate = FILL_RATES.find((item) => item.id === (next.rateId ?? rateId))
    const nextResolution = FILL_RESOLUTIONS.find((item) => item.id === (next.resolutionId ?? resolutionId))
    const nextBeats = next.beats ?? beats
    const nextCells = getRandomFill(
      nextBeats * nextRate.notesPerBeat,
      nextResolution.stroke,
      nextRate.id,
      downvotedRef.current,
    )
    setFill({ cells: nextCells, tempo: randomInt(...tempoRange) })
    setUpvoted(null)
    return nextCells
  }

  function stopReveal() {
    window.clearInterval(revealTimerRef.current)
    setReveal(null)
  }

  function generateByHand(next) {
    stopReveal()
    generate(next)
    setManualFillCount((count) => count + 1)
  }

  // A new fill in a session scrambles for a moment, then settles left to right.
  function revealNewFill() {
    const length = generate().flatMap((cell) => cell.strokes).length
    const frameMs = 70
    let frame = 0

    function step() {
      const progress = (frame * frameMs) / PRACTICE_REVEAL_MS
      frame += 1
      if (progress >= 1) {
        stopReveal()
        return
      }
      setReveal({
        settled: Math.floor(Math.max(0, (progress - 0.3) / 0.7) * length),
        noise: Array.from({ length }, () => 'RLK'[randomInt(0, 2)]),
      })
    }

    window.clearInterval(revealTimerRef.current)
    step()
    revealTimerRef.current = window.setInterval(step, frameMs)
  }

  function updateRate(nextRateId) {
    setRateId(nextRateId)
    generateByHand({ rateId: nextRateId })
  }

  function updateResolution(nextResolutionId) {
    setResolutionId(nextResolutionId)
    generateByHand({ resolutionId: nextResolutionId })
  }

  function updateBeats(event) {
    const nextBeats = Number(event.target.value)
    setBeats(nextBeats)
    generateByHand({ beats: nextBeats })
  }

  // A fill whose tempo falls outside the new range is pulled back inside it.
  function updateTempoRange(nextRange) {
    setTempoRange(nextRange)
    setFill((current) => ({ ...current, tempo: clamp(current.tempo, nextRange[0], nextRange[1]) }))
  }

  function describeFill() {
    return {
      strokes: strokes.join(''),
      resolution: resolution.stroke,
      rateId,
      beats,
      tempo: fill.tempo,
      cells: cells.map((cell) => cell.pattern),
      ...(source && { source }),
    }
  }

  function upvote() {
    sendFeedback('fill', { vote: 'up', ...describeFill() })
    setUpvoted(fill)
  }

  function downvote() {
    sessionControlRef.current?.pause()
    setIsFeedbackOpen(true)
  }

  function submitDownvote({ tags, note }) {
    const described = describeFill()
    sendFeedback('fill', { vote: 'down', ...described, tags, note })

    const key = `${described.strokes}>${described.resolution}`
    downvotedRef.current.add(key)
    rememberDownvote('fill', key)

    setIsFeedbackOpen(false)
    setManualFillCount((count) => count + 1)
    if (sessionControlRef.current) {
      sessionControlRef.current.resume({ newFill: true })
    } else {
      revealNewFill()
    }
  }

  function cancelDownvote() {
    setIsFeedbackOpen(false)
    sessionControlRef.current?.resume()
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Fill Generator</h1>

        <div className="sticking-toolbar">
          <div className="control-card">
            <span className="control-label">Rate</span>
            <div className="sticking-chips">
              {FILL_RATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ear-level-chip${item.id === rateId ? ' is-active' : ''}`}
                  aria-pressed={item.id === rateId}
                  onClick={() => updateRate(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <span className="control-label">Resolve On</span>
            <div className="sticking-chips">
              {FILL_RESOLUTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ear-level-chip${item.id === resolutionId ? ' is-active' : ''}`}
                  aria-pressed={item.id === resolutionId}
                  onClick={() => updateResolution(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="sticking-beats">Length</label>
            <div className="range-value">{beats} {beats === 1 ? 'beat' : 'beats'}</div>
            <input
              id="sticking-beats"
              className="range-input"
              type="range"
              min="1"
              max="4"
              step="1"
              value={beats}
              onChange={updateBeats}
            />
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="sticking-tempo-range">Tempo Range</label>
            <div className="range-value">{tempoRange[0]}–{tempoRange[1]} BPM</div>
            <TempoRangeSlider id="sticking-tempo-range" value={tempoRange} onChange={updateTempoRange} />
          </div>
        </div>

        <PracticeSession
          itemName="fill"
          practiceTool="fill"
          tempo={fill.tempo}
          onNewItem={revealNewFill}
          manualFillCount={manualFillCount}
          controlRef={sessionControlRef}
        />

        <div className="sticking-board surface-card">
          {source && (
            <div className={`fill-source-badge${reveal ? ' is-hidden' : ''}`} title={`Fill source: ${source}`}>
              {source}
            </div>
          )}
          <FillNotation
            steps={notationSteps}
            notesPerBeat={rate.notesPerBeat}
            beats={strokes.length / rate.notesPerBeat}
            landing={resolution}
          />

          <div className="sticking-board-actions">
            {canVote ? (
              <>
                <button
                  className={`sticking-vote${upvoted === fill ? ' is-active' : ''}`}
                  type="button"
                  disabled={reveal !== null || upvoted === fill}
                  onClick={upvote}
                  aria-label={upvoted === fill ? 'Liked' : 'Thumbs up'}
                  title={upvoted === fill ? 'Liked' : 'Thumbs up'}
                >
                  <ThumbIcon />
                </button>
                <button
                  className="sticking-vote"
                  type="button"
                  disabled={reveal !== null}
                  onClick={downvote}
                  aria-label="Thumbs down"
                  title="Thumbs down"
                >
                  <ThumbIcon down />
                </button>
              </>
            ) : null}
            <button className="primary-button" type="button" onClick={() => generateByHand()}>
              Generate Fill
            </button>
          </div>
        </div>

        <div className={`surface-card sticking-built-from${reveal ? ' is-hidden' : ''}`} style={cardStyle}>
          <div className="stat-label">Built From</div>
          <ol className="sticking-cells">
            {cells.map((cell, index) => (
              <li key={index}>
                <span className="sticking-line">{cell.pattern}</span>
                <span className="sticking-cell-name">{cell.name}</span>
              </li>
            ))}
          </ol>
        </div>

        <GeneratorFeedbackDialog
          open={isFeedbackOpen}
          summary={cells.map((cell) => cell.pattern).join(' ')}
          tags={FILL_FEEDBACK_TAGS}
          submitLabel="Log & New Fill"
          onSubmit={submitDownvote}
          onCancel={cancelDownvote}
        />
      </section>
    </div>
  )
}

// A groove on a drum staff (see src/lib/drumNotation.js). Wide screens get
// two bars to a line, phones one. Falls back to `fallback` text until (or
// unless) VexFlow loads.
function GrooveNotation({ label, fallback, slotsPerBeat, bars, voices, labels, feel, repeat }) {
  const hostRef = useRef(null)
  const [vexflow, setVexflow] = useState(null)
  const [failed, setFailed] = useState(false)
  const [isWide, setIsWide] = useState(true)

  useEffect(() => {
    let cancelled = false
    loadVexFlow()
      .then((module) => {
        if (!cancelled) setVexflow(module)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const observer = new ResizeObserver(([entry]) => setIsWide(entry.contentRect.width >= 720))
    observer.observe(host)
    return () => observer.disconnect()
  }, [failed])

  useEffect(() => {
    const host = hostRef.current
    if (!vexflow || !host) return
    const style = getComputedStyle(host)
    const token = (name) => style.getPropertyValue(name).trim()

    renderDrumNotation(host, vexflow, {
      slotsPerBeat,
      bars,
      voices,
      labels,
      feel,
      repeat,
      barsPerLine: isWide ? 2 : 1,
      colors: { ink: token('--text'), muted: token('--text-muted') },
      font: style.fontFamily,
    })
  }, [vexflow, slotsPerBeat, bars, voices, labels, feel, repeat, isWide])

  if (failed) {
    return <div className="sticking-line fill-notation-fallback">{fallback}</div>
  }

  return <div ref={hostRef} className="fill-notation groove-notation" role="img" aria-label={label} />
}

function countLabel(slot, slotsPerBeat) {
  const offset = slot % slotsPerBeat
  if (offset === 0) return String((Math.floor(slot / slotsPerBeat) % 4) + 1)
  return COUNT_SYLLABLES[slotsPerBeat][offset]
}

// Now and then a true PAS rudiment instead of a chained sticking. The choice
// is made first, so the recent-history check can't crowd the few rudiments out.
function getRandomHandSticking(length, rateId, downvoted) {
  const strokesOf = (cells) => cells.flatMap((cell) => cell.strokes).join('')
  const isRudiment = Math.random() < RUDIMENT_CHANCE && rudimentsFor(rateId, length).length > 0
  const draw = isRudiment ? () => drawRudiment(rateId, length) : () => drawHandSticking(length)
  return drawFresh('sticking', draw, {
    idOf: (cells) => `${rateId}:${strokesOf(cells)}`,
    downvoteKeyOf: strokesOf,
    downvoted,
  })
}

// Hands only: a short cycle of rudiment cells (or now and then one true PAS
// rudiment), repeated to fill a bar and looped. Flams and drags are written
// lR and llR. The Fill Generator covers hands and kick together.
function StickingGeneratorPage() {
  const [rateId, setRateId] = useSetting('sticking', 'rateId', 'sixteenth', (id) => HAND_RATES.some((item) => item.id === id))
  const [beats, setBeats] = useSetting('sticking', 'beats', 2, (value) => HAND_CYCLE_BEATS.includes(value))
  const [accents, setAccents] = useSetting('sticking', 'accents', true)
  const [tempoRange, setTempoRange] = useSetting('sticking', 'tempoRange', FILL_DEFAULT_TEMPO_RANGE, isTempoRange)
  const rate = HAND_RATES.find((item) => item.id === rateId)
  const downvotedRef = useDownvotes('sticking', (entry) => entry.strokes)
  const [pattern, setPattern] = useState(() => ({
    cells: getRandomHandSticking(beats * rate.notesPerBeat, rateId, new Set(readStoredList(downvotesKey('sticking')))),
    tempo: randomInt(...FILL_DEFAULT_TEMPO_RANGE),
  }))
  const [manualCount, setManualCount] = useState(0)
  const [reveal, setReveal] = useState(null)
  const [upvoted, setUpvoted] = useState(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
  const canVote = useCanVote()
  const revealTimerRef = useRef(null)
  const sessionControlRef = useRef(null)
  const { cells } = pattern
  const strokes = useMemo(() => cells.flatMap((cell) => cell.strokes), [cells])
  const rudiment = cells.length === 1 && cells[0].number ? cells[0] : null

  useEffect(() => {
    rememberInHistory('sticking', `${rateId}:${strokes.join('')}`)
  }, [strokes, rateId])

  useEffect(() => () => window.clearInterval(revealTimerRef.current), [])

  // The cycle repeated to fill the bar, accents where each cell has them (the
  // first stroke of a chained cell, or where PAS marks them).
  const notation = useMemo(() => {
    const accented = new Set()
    cells.reduce((start, cell) => {
      cell.accents.forEach((index) => accented.add(start + index))
      return start + cell.strokes.length
    }, 0)

    const slotsPerBar = rate.notesPerBeat * 4
    const hits = {}
    const labels = []
    for (let slot = 0; slot < slotsPerBar; slot += 1) {
      const index = slot % strokes.length
      const isScrambling = reveal !== null && index >= reveal.settled
      const hand = strokeHand(strokes[index])
      if (!isScrambling && !hand) continue
      const grace = isScrambling ? '' : strokeGrace(strokes[index])
      hits[slot] = { keys: [DRUM_KEYS.snare], accent: accents && !isScrambling && accented.has(index), grace: grace.length }
      labels.push({ slot, row: 0, text: isScrambling ? reveal.noise[index] : hand, grace, color: isScrambling ? 'var(--text-muted)' : undefined })
      labels.push({ slot, row: 1, text: countLabel(slot, rate.notesPerBeat) })
    }
    return { voices: [{ stem: 1, hits }], labels }
  }, [cells, strokes, rate, accents, reveal])

  function generate(next = {}) {
    const nextRate = HAND_RATES.find((item) => item.id === (next.rateId ?? rateId))
    const nextBeats = next.beats ?? beats
    const nextCells = getRandomHandSticking(nextBeats * nextRate.notesPerBeat, nextRate.id, downvotedRef.current)
    setPattern({ cells: nextCells, tempo: randomInt(...tempoRange) })
    setUpvoted(null)
    return nextCells
  }

  function stopReveal() {
    window.clearInterval(revealTimerRef.current)
    setReveal(null)
  }

  function generateByHand(next) {
    stopReveal()
    generate(next)
    setManualCount((count) => count + 1)
  }

  // A new sticking in a session scrambles for a moment, then settles left to right.
  function revealNew() {
    const length = generate().flatMap((cell) => cell.strokes).length
    const frameMs = 70
    let frame = 0

    function step() {
      const progress = (frame * frameMs) / PRACTICE_REVEAL_MS
      frame += 1
      if (progress >= 1) {
        stopReveal()
        return
      }
      setReveal({
        settled: Math.floor(Math.max(0, (progress - 0.3) / 0.7) * length),
        noise: Array.from({ length }, () => 'RL'[randomInt(0, 1)]),
      })
    }

    window.clearInterval(revealTimerRef.current)
    step()
    revealTimerRef.current = window.setInterval(step, frameMs)
  }

  function updateTempoRange(nextRange) {
    setTempoRange(nextRange)
    setPattern((current) => ({ ...current, tempo: clamp(current.tempo, nextRange[0], nextRange[1]) }))
  }

  function describe() {
    return {
      strokes: strokes.join(''),
      rateId,
      beats,
      accents,
      tempo: pattern.tempo,
      cells: cells.map((cell) => cell.pattern),
      ...(rudiment && { rudiment: rudiment.number }),
    }
  }

  function upvote() {
    sendFeedback('sticking', { vote: 'up', ...describe() })
    setUpvoted(pattern)
  }

  function downvote() {
    sessionControlRef.current?.pause()
    setIsFeedbackOpen(true)
  }

  function submitDownvote({ tags, note }) {
    const described = describe()
    sendFeedback('sticking', { vote: 'down', ...described, tags, note })
    downvotedRef.current.add(described.strokes)
    rememberDownvote('sticking', described.strokes)

    setIsFeedbackOpen(false)
    setManualCount((count) => count + 1)
    if (sessionControlRef.current) {
      sessionControlRef.current.resume({ newFill: true })
    } else {
      revealNew()
    }
  }

  function cancelDownvote() {
    setIsFeedbackOpen(false)
    sessionControlRef.current?.resume()
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Sticking Generator</h1>

        <div className="sticking-toolbar">
          <div className="control-card">
            <span className="control-label">Rate</span>
            <div className="sticking-chips">
              {HAND_RATES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`ear-level-chip${item.id === rateId ? ' is-active' : ''}`}
                  aria-pressed={item.id === rateId}
                  onClick={() => {
                    setRateId(item.id)
                    generateByHand({ rateId: item.id })
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <span className="control-label">Cycle</span>
            <div className="sticking-chips">
              {HAND_CYCLE_BEATS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`ear-level-chip${item === beats ? ' is-active' : ''}`}
                  aria-pressed={item === beats}
                  onClick={() => {
                    setBeats(item)
                    generateByHand({ beats: item })
                  }}
                >
                  {item} {item === 1 ? 'beat' : 'beats'}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <span className="control-label">Accents</span>
            <div className="sticking-chips">
              {[true, false].map((item) => (
                <button
                  key={String(item)}
                  type="button"
                  className={`ear-level-chip${item === accents ? ' is-active' : ''}`}
                  aria-pressed={item === accents}
                  onClick={() => setAccents(item)}
                >
                  {item ? 'On' : 'Off'}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="hand-tempo-range">Tempo Range</label>
            <div className="range-value">{tempoRange[0]}–{tempoRange[1]} BPM</div>
            <TempoRangeSlider id="hand-tempo-range" value={tempoRange} onChange={updateTempoRange} />
          </div>
        </div>

        <PracticeSession
          itemName="sticking"
          practiceTool="sticking"
          tempo={pattern.tempo}
          onNewItem={revealNew}
          manualFillCount={manualCount}
          controlRef={sessionControlRef}
        />

        <div className="sticking-board surface-card">
          {rudiment ? (
            <div className={`fill-source-badge${reveal ? ' is-hidden' : ''}`} title={`PAS International Drum Rudiment No. ${rudiment.number}`}>
              True Rudiment · {rudiment.name}
            </div>
          ) : null}
          <GrooveNotation
            label={`${rudiment ? `${rudiment.name}: ` : 'Sticking: '}${strokes.join(' ')}, repeated through the bar`}
            fallback={strokes.join(' ')}
            slotsPerBeat={rate.notesPerBeat}
            bars={1}
            voices={notation.voices}
            labels={notation.labels}
            repeat
          />

          <div className="sticking-board-actions">
            {canVote ? (
              <>
                <button
                  className={`sticking-vote${upvoted === pattern ? ' is-active' : ''}`}
                  type="button"
                  disabled={reveal !== null || upvoted === pattern}
                  onClick={upvote}
                  aria-label={upvoted === pattern ? 'Liked' : 'Thumbs up'}
                  title={upvoted === pattern ? 'Liked' : 'Thumbs up'}
                >
                  <ThumbIcon />
                </button>
                <button
                  className="sticking-vote"
                  type="button"
                  disabled={reveal !== null}
                  onClick={downvote}
                  aria-label="Thumbs down"
                  title="Thumbs down"
                >
                  <ThumbIcon down />
                </button>
              </>
            ) : null}
            <button className="primary-button" type="button" onClick={() => generateByHand()}>
              Generate Sticking
            </button>
          </div>
        </div>

        <div className={`surface-card sticking-built-from${reveal ? ' is-hidden' : ''}`} style={cardStyle}>
          <div className="stat-label">{rudiment ? 'True Rudiment' : 'Built From'}</div>
          <ol className="sticking-cells">
            {cells.map((cell, index) => (
              <li key={index}>
                <span className="sticking-line">{cell.display}</span>
                <span className="sticking-cell-name">{cell.number ? `PAS No. ${cell.number}, ${cell.name}` : cell.name}</span>
              </li>
            ))}
          </ol>
        </div>

        <GeneratorFeedbackDialog
          open={isFeedbackOpen}
          summary={rudiment ? `${rudiment.name}: ${rudiment.display}` : cells.map((cell) => cell.display).join(' · ')}
          tags={STICKING_FEEDBACK_TAGS}
          submitLabel="Log & New Sticking"
          onSubmit={submitDownvote}
          onCancel={cancelDownvote}
        />
      </section>
    </div>
  )
}

const INDEPENDENCE_DEFAULT_TEMPO_RANGE = [60, 120]
const INDEPENDENCE_FEELS = [
  { id: null, label: 'Either' },
  { id: 'swing', label: 'Swing' },
  { id: 'straight', label: 'Straight' },
]

function getRandomExercise(feel, downvoted) {
  return drawFresh('independence', () => generateIndependenceExercise(feel), {
    idOf: (exercise) => exercise.key,
    downvoteKeyOf: (exercise) => exercise.key,
    downvoted,
    attempts: 300,
  })
}

// Hands in the stems-up voice, feet stems down; limbs sharing a slot become
// one chord.
function exerciseNotation(exercise) {
  const up = {}
  const down = {}
  const labels = []
  const slots = new Set()

  exercise.parts.forEach((item) => {
    item.hits.forEach((hit) => {
      const target = isHand(item.limb) ? up : down
      const key = DRUM_KEYS[INSTRUMENTS[hit.inst].id]
      target[hit.slot] ??= { keys: [], accent: false }
      if (!target[hit.slot].keys.includes(key)) target[hit.slot].keys.push(key)
      if (hit.accent) target[hit.slot].accent = true
      if (hit.sticking) labels.push({ slot: hit.slot, row: 0, text: hit.sticking })
      slots.add(hit.slot)
    })
  })

  slots.forEach((slot) => labels.push({ slot, row: 1, text: countLabel(slot, exercise.slotsPerBeat) }))
  return { voices: [{ stem: 1, hits: up }, { stem: -1, hits: down }], labels }
}

function RudimentNotation({ rudiment }) {
  const hostRef = useRef(null)
  const [vexflow, setVexflow] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadVexFlow()
      .then((module) => {
        if (!cancelled) setVexflow(module)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!vexflow || !host) return
    const style = getComputedStyle(host)
    renderRudiment(host, vexflow, {
      groups: rudiment.groups,
      bothLeads: rudiment.bothLeads,
      parse: parseGroup,
      colors: { ink: style.getPropertyValue('--text').trim() },
      font: style.fontFamily,
    })
  }, [vexflow, rudiment])

  if (failed) return <div className="sticking-line fill-notation-fallback">{rudiment.name}</div>
  return <div ref={hostRef} className="rudiment-notation" role="img" aria-label={`${rudiment.name}, PAS No. ${rudiment.number}`} />
}

// Numbers still on the PAS list, in case a saved pool ever holds anything else.
function isRudimentPool(value) {
  return Array.isArray(value) && value.length > 0 && value.every((number) => RUDIMENT_NUMBERS.includes(number))
}

// The practice "question" is one PAS rudiment at a tempo from the range, drawn
// from the person's pool: all 40 until they log in and choose their own.
function RudimentsPage() {
  const person = usePracticePin()
  const [pool, setPool] = useSetting('rudiments', 'pool', RUDIMENT_NUMBERS, isRudimentPool)
  const [tempoRange, setTempoRange] = useSetting('rudiments', 'tempoRange', RUDIMENTS_DEFAULT_TEMPO_RANGE, isTempoRange)
  const [question, setQuestion] = useState(() => ({
    rudiment: pickRudiment(pool, null),
    tempo: randomInt(...tempoRange),
  }))
  const [manualCount, setManualCount] = useState(0)
  const [isChoosing, setIsChoosing] = useState(false)
  const activePool = person ? pool : RUDIMENT_NUMBERS
  const { rudiment } = question

  function next(fromPool = activePool) {
    setQuestion({ rudiment: pickRudiment(fromPool, rudiment.number), tempo: randomInt(...tempoRange) })
  }

  function nextByHand() {
    next()
    setManualCount((count) => count + 1)
  }

  function updateTempoRange(nextRange) {
    setTempoRange(nextRange)
    setQuestion((current) => ({ ...current, tempo: clamp(current.tempo, nextRange[0], nextRange[1]) }))
  }

  // The pool can't be emptied, so there's always a rudiment to draw.
  function changePool(nextPool) {
    if (nextPool.length === 0) return
    setPool(nextPool)
    if (!nextPool.includes(rudiment.number)) next(nextPool)
  }

  function toggle(number) {
    changePool(pool.includes(number) ? pool.filter((item) => item !== number) : [...pool, number])
  }

  function setFamily(family, included) {
    const numbers = RUDIMENTS.filter((item) => item.family === family).map((item) => item.number)
    const others = pool.filter((number) => !numbers.includes(number))
    changePool(included ? [...others, ...numbers] : others)
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Rudiments</h1>

        <div className="sticking-toolbar rudiment-toolbar">
          <div className="control-card">
            <label className="control-label" htmlFor="rudiment-tempo-range">Tempo Range</label>
            <div className="range-value">{tempoRange[0]}–{tempoRange[1]} BPM</div>
            <TempoRangeSlider id="rudiment-tempo-range" value={tempoRange} onChange={updateTempoRange} />
          </div>

          <div className="control-card">
            <span className="control-label">Your Rudiments</span>
            <div className="range-value">{activePool.length} of {RUDIMENTS.length}</div>
            {person ? (
              <button className="secondary-button" type="button" aria-expanded={isChoosing} onClick={() => setIsChoosing((value) => !value)}>
                {isChoosing ? 'Done' : 'Choose Rudiments'}
              </button>
            ) : (
              <p className="rudiment-login-note">Log in to choose your own.</p>
            )}
          </div>
        </div>

        {person && isChoosing ? (
          <div className="surface-card rudiment-picker" style={{ ...cardStyle, marginBottom: '18px' }}>
            {RUDIMENT_FAMILIES.map((family) => {
              const members = RUDIMENTS.filter((item) => item.family === family)
              return (
                <div className="rudiment-family" key={family}>
                  <div className="rudiment-family-header">
                    <span className="control-label">{family}</span>
                    <button className="text-link rudiment-family-action" type="button" onClick={() => setFamily(family, true)}>All</button>
                    <button className="text-link rudiment-family-action" type="button" onClick={() => setFamily(family, false)}>None</button>
                  </div>
                  <div className="sticking-chips">
                    {members.map((item) => (
                      <button
                        key={item.number}
                        type="button"
                        className={`ear-level-chip${pool.includes(item.number) ? ' is-active' : ''}`}
                        aria-pressed={pool.includes(item.number)}
                        onClick={() => toggle(item.number)}
                      >
                        {item.number}. {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        ) : null}

        <PracticeSession
          itemName="rudiment"
          practiceTool="rudiments"
          tempo={question.tempo}
          onNewItem={() => next()}
          manualFillCount={manualCount}
        />

        <div className="sticking-board surface-card">
          <h2 className="card-title rudiment-title">{rudiment.number}. {rudiment.name}</h2>
          <div className="range-value">{question.tempo} BPM</div>
          <RudimentNotation rudiment={rudiment} />
          <div className="sticking-board-actions">
            <button className="primary-button" type="button" onClick={nextByHand}>
              Next Rudiment
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

function IndependencePage() {
  const [feel, setFeel] = useSetting('independence', 'feel', null, (id) => INDEPENDENCE_FEELS.some((item) => item.id === id))
  const [tempoRange, setTempoRange] = useSetting('independence', 'tempoRange', INDEPENDENCE_DEFAULT_TEMPO_RANGE, isTempoRange)
  const downvotedRef = useDownvotes('independence', (entry) => entry.key)
  const [exercise, setExercise] = useState(() => ({
    ...getRandomExercise(null, new Set(readStoredList(downvotesKey('independence')))),
    tempo: randomInt(...INDEPENDENCE_DEFAULT_TEMPO_RANGE),
  }))
  const [manualCount, setManualCount] = useState(0)
  const [upvoted, setUpvoted] = useState(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
  const canVote = useCanVote()
  const sessionControlRef = useRef(null)
  const notation = useMemo(() => exerciseNotation(exercise), [exercise])

  useEffect(() => {
    rememberInHistory('independence', exercise.key)
  }, [exercise.key])

  function generate(nextFeel = feel) {
    setExercise({ ...getRandomExercise(nextFeel, downvotedRef.current), tempo: randomInt(...tempoRange) })
    setUpvoted(null)
  }

  function generateByHand(nextFeel) {
    generate(nextFeel)
    setManualCount((count) => count + 1)
  }

  function updateTempoRange(nextRange) {
    setTempoRange(nextRange)
    setExercise((current) => ({ ...current, tempo: clamp(current.tempo, nextRange[0], nextRange[1]) }))
  }

  function describe() {
    return { key: exercise.key, title: exercise.title, feel: exercise.feel, tempo: exercise.tempo }
  }

  function upvote() {
    sendFeedback('independence', { vote: 'up', ...describe() })
    setUpvoted(exercise)
  }

  function downvote() {
    sessionControlRef.current?.pause()
    setIsFeedbackOpen(true)
  }

  function submitDownvote({ tags, note }) {
    sendFeedback('independence', { vote: 'down', ...describe(), tags, note })
    downvotedRef.current.add(exercise.key)
    rememberDownvote('independence', exercise.key)

    setIsFeedbackOpen(false)
    setManualCount((count) => count + 1)
    if (sessionControlRef.current) {
      sessionControlRef.current.resume({ newFill: true })
    } else {
      generate()
    }
  }

  function cancelDownvote() {
    setIsFeedbackOpen(false)
    sessionControlRef.current?.resume()
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Independence</h1>

        <div className="sticking-toolbar independence-toolbar">
          <div className="control-card">
            <span className="control-label">Feel</span>
            <div className="sticking-chips">
              {INDEPENDENCE_FEELS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={`ear-level-chip${item.id === feel ? ' is-active' : ''}`}
                  aria-pressed={item.id === feel}
                  onClick={() => {
                    setFeel(item.id)
                    generateByHand(item.id)
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="independence-tempo-range">Tempo Range</label>
            <div className="range-value">{tempoRange[0]}–{tempoRange[1]} BPM</div>
            <TempoRangeSlider id="independence-tempo-range" value={tempoRange} onChange={updateTempoRange} />
          </div>
        </div>

        <PracticeSession
          itemName="exercise"
          practiceTool="independence"
          tempo={exercise.tempo}
          cycleBars={exercise.bars}
          onNewItem={() => generate()}
          manualFillCount={manualCount}
          controlRef={sessionControlRef}
        />

        <div className="sticking-board surface-card">
          <div key={exercise.key} className="independence-exercise">
            <h2 className="card-title independence-title">{exercise.title}</h2>
            <GrooveNotation
              label={`${exercise.title}. ${exercise.parts.map((item) => `${limbName(item.limb)}: ${item.text}`).join('. ')}`}
              fallback={exercise.parts.map((item) => `${limbName(item.limb)}: ${item.text}`).join(' · ')}
              slotsPerBeat={exercise.slotsPerBeat}
              bars={exercise.bars}
              voices={notation.voices}
              labels={notation.labels}
              feel={exercise.feel === 'swing' ? 'Swing' : 'Straight'}
              repeat
            />
          </div>

          <div className="sticking-board-actions">
            {canVote ? (
              <>
                <button
                  className={`sticking-vote${upvoted === exercise ? ' is-active' : ''}`}
                  type="button"
                  disabled={upvoted === exercise}
                  onClick={upvote}
                  aria-label={upvoted === exercise ? 'Liked' : 'Thumbs up'}
                  title={upvoted === exercise ? 'Liked' : 'Thumbs up'}
                >
                  <ThumbIcon />
                </button>
                <button className="sticking-vote" type="button" onClick={downvote} aria-label="Thumbs down" title="Thumbs down">
                  <ThumbIcon down />
                </button>
              </>
            ) : null}
            <button className="primary-button" type="button" onClick={() => generateByHand()}>
              New Exercise
            </button>
          </div>
        </div>

        <GeneratorFeedbackDialog
          open={isFeedbackOpen}
          summary={exercise.title}
          tags={INDEPENDENCE_FEEDBACK_TAGS}
          submitLabel="Log & New Exercise"
          onSubmit={submitDownvote}
          onCancel={cancelDownvote}
        />
      </section>
    </div>
  )
}

// The horns: the chord voicing on detuned saws through an opening filter.
// Short hits bark and stop; long ones hold for their written length.
// `level` scales the whole thing, so rhythm cues can sit under the set-ups.
function playHornHit(ctx, out, time, { midi, long, seconds, level = 1 }) {
  const holdUntil = time + (long ? Math.max(0.2, seconds - 0.05) : 0.09)
  const endsAt = holdUntil + (long ? 0.18 : 0.14)
  const output = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  filter.type = 'lowpass'
  filter.Q.value = 1.2
  filter.frequency.setValueAtTime(500, time)
  filter.frequency.exponentialRampToValueAtTime(4200, time + 0.025)
  filter.frequency.exponentialRampToValueAtTime(long ? 2200 : 1400, time + 0.18)
  output.gain.setValueAtTime(0.0001, time)
  output.gain.exponentialRampToValueAtTime(0.32 * level, time + 0.012)
  output.gain.exponentialRampToValueAtTime((long ? 0.2 : 0.16) * level, time + 0.1)
  output.gain.setValueAtTime((long ? 0.2 : 0.16) * level, holdUntil)
  output.gain.exponentialRampToValueAtTime(0.0001, endsAt)
  filter.connect(output)
  output.connect(out)

  // Balanced for seven voices, however many the chord has.
  const voiceLevel = 0.05 * Math.min(1.4, 7 / midi.length)
  midi.forEach((note, index) => {
    ;[-6, 6].forEach((cents) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sawtooth'
      oscillator.frequency.value = midiToFreq(note)
      oscillator.detune.value = cents
      gain.gain.value = index === 0 ? voiceLevel * 1.8 : voiceLevel
      oscillator.connect(gain)
      gain.connect(filter)
      oscillator.start(time)
      oscillator.stop(endsAt + 0.02)
    })
  })
}

const SET_UP_BAND_OPTIONS = [
  { id: 'full', label: 'Full band' },
  { id: 'horns', label: 'Horns only' },
  { id: 'off', label: 'Off' },
]

const SET_UP_DEFAULT_TEMPO_RANGE = SET_UP_FEELS[0].tempoRange
// "All" draws a feel for every phrase, each at a tempo from its own range.
const SET_UP_FEEL_OPTIONS = [...SET_UP_FEELS, { id: 'all', label: 'All' }]
const SET_UP_ROTATION_OPTIONS = [
  { seconds: PRACTICE_EVERY_CYCLE, label: 'Every phrase' },
  ...PRACTICE_ROTATION_OPTIONS,
]

// A phrase with its tempo and the band's part for it, played through its
// repeats.
function withBand(phrase, tempo) {
  return { ...phrase, tempo, band: arrangeBand(performPhrase(phrase)) }
}

function pickWeightedFeel() {
  let roll = Math.random() * SET_UP_FEELS.reduce((total, item) => total + item.weight, 0)
  return SET_UP_FEELS.find((item) => (roll -= item.weight) < 0) ?? SET_UP_FEELS[0]
}

function getRandomSetUpPhrase(options, downvoted) {
  return drawFresh('setups', () => generateSetUpPhrase(options), {
    idOf: (phrase) => phrase.key,
    downvoteKeyOf: (phrase) => phrase.key,
    downvoted,
    attempts: 20,
  })
}

// A Sight Reading piece drawn as a chart (see src/lib/chartNotation.js):
// four bars to a line on wide screens, two on phones. It sits in a window
// that fits the screen, and `followRef` gets a scrollToBeat(beat) that
// slides it along with the music, `beat` counted as played (`performance`
// maps it to the written bar): the line being played rises from the second
// row to the top as it goes, so the next lines are always in view to read
// ahead. Before the last time through a repeat, the chart holds with the
// repeated section's first line at the top, so the whole section stays in
// view for the jump back.
function ChartNotation({ label, fallback, bars, notes, fills, solos, marks, repeat, performance, end, sections, feel, tempo, followRef }) {
  const hostRef = useRef(null)
  const viewportRef = useRef(null)
  const layoutRef = useRef(null)
  // When this piece's chart was first written in; a redraw just after (the
  // phone layout settling) writes it in again, later ones don't.
  const revealedAtRef = useRef(null)
  const [vexflow, setVexflow] = useState(null)
  const [failed, setFailed] = useState(false)
  const [isWide, setIsWide] = useState(true)

  useEffect(() => {
    let cancelled = false
    loadVexFlow()
      .then((module) => {
        if (!cancelled) setVexflow(module)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const observer = new ResizeObserver(([entry]) => setIsWide(entry.contentRect.width >= 640))
    observer.observe(host)
    return () => observer.disconnect()
  }, [failed])

  useEffect(() => {
    const host = hostRef.current
    if (!vexflow || !host) return
    const style = getComputedStyle(host)
    const token = (name) => style.getPropertyValue(name).trim()
    layoutRef.current = renderChartNotation(host, vexflow, {
      bars,
      notes,
      fills,
      solos,
      marks,
      repeat,
      end,
      sections,
      feel,
      tempo,
      barsPerLine: isWide ? 4 : 2,
      barWidth: isWide ? 230 : 160,
      colors: { ink: token('--text'), muted: token('--text-muted'), accent: token('--accent-quiet') },
      font: style.fontFamily,
    })
    const now = window.performance.now()
    revealedAtRef.current ??= now
    const isNew = now - revealedAtRef.current < 400
    if (isNew && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) revealChart(host, layoutRef.current)
  }, [vexflow, bars, notes, fills, solos, marks, repeat, end, sections, feel, tempo, isWide])

  useEffect(() => {
    if (!followRef) return undefined
    followRef.current = {
      scrollToBeat(playedBeat) {
        const layout = layoutRef.current
        const viewport = viewportRef.current
        const svg = hostRef.current?.querySelector('svg')
        if (!layout || !viewport || !svg) return
        const scale = svg.getBoundingClientRect().width / layout.width
        const beatsPerLine = layout.barsPerLine * 4
        // Room above each staff for the directions, the cue line and the
        // tempo marking.
        const headroom = layout.firstLineTop - 62
        const topAt = (beat) => {
          const linePosition = Math.max(0, beat) / beatsPerLine
          return linePosition < 1 ? linePosition * headroom : headroom + (linePosition - 1) * layout.lineHeight
        }
        const index = Math.max(0, Math.min(performance.length - 1, Math.floor(playedBeat / 4)))
        const entry = performance[index]
        let top = topAt(entry.bar * 4 + Math.max(0, playedBeat - index * 4))
        if (entry.passes > 1) {
          // The repeated section's first line at the top.
          const hold = topAt((Math.floor(repeat.bar / layout.barsPerLine) + 1) * beatsPerLine)
          if (entry.pass === 0) top = Math.min(top, hold)
          else if (entry.pass < entry.passes - 1) top = hold
          else top = Math.max(top, hold)
        }
        viewport.scrollTop = Math.min(top * scale, viewport.scrollHeight - viewport.clientHeight)
      },
    }
    return () => {
      followRef.current = null
    }
  }, [followRef, performance, repeat])

  if (failed) return <div className="sticking-line fill-notation-fallback">{fallback}</div>
  return (
    <div ref={viewportRef} className="chart-viewport">
      <div ref={hostRef} className="fill-notation chart-notation" role="img" aria-label={label} />
    </div>
  )
}

function ChoiceChips({ items, isActive, onPick }) {
  return (
    <div className="sticking-chips">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          className={`ear-level-chip${isActive(item) ? ' is-active' : ''}`}
          aria-pressed={isActive(item)}
          onClick={() => onPick(item)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

const SET_UP_LENGTH_OPTIONS = SET_UP_LENGTHS.map((count) => ({ count, label: `${count} bars` }))

const SET_UP_CUE_OPTIONS = [
  { on: true, label: 'On' },
  { on: false, label: 'Off' },
]

function SightReadingPage() {
  const [feel, setFeel] = useSetting('sight-reading', 'feel', 'all', (id) => id === 'all' || SET_UP_FEELS.some((item) => item.id === id))
  const [bars, setBars] = useSetting('sight-reading', 'bars', 32, (value) => SET_UP_LENGTHS.includes(value))
  const [fillBeats, setFillBeats] = useSetting('sight-reading', 'fillBeats', null, (value) => value === null || SET_UP_FILL_LENGTHS.some((item) => item.beats === value))
  const [cues, setCues] = useSetting('sight-reading', 'cues', true)
  const [repeats, setRepeats] = useSetting('sight-reading', 'repeats', true)
  const [tempoRange, setTempoRange] = useSetting('sight-reading', 'tempoRange', SET_UP_DEFAULT_TEMPO_RANGE, isTempoRange)
  const [band, setBand] = useSetting('sight-reading', 'band', 'full', (id) => SET_UP_BAND_OPTIONS.some((item) => item.id === id))
  const [click, setClick] = useSetting('sight-reading', 'click', true)
  const bandBusRef = useRef(null)
  const boardRef = useRef(null)
  const followRef = useRef(null)
  const playClockRef = useRef(null)
  const followFrameRef = useRef(0)
  const downvotedRef = useDownvotes('setups', (entry) => entry.key)
  // The page opens on "All": a feel drawn by weight, at its own tempos.
  const [phrase, setPhrase] = useState(() => {
    const firstFeel = pickWeightedFeel()
    return withBand(
      getRandomSetUpPhrase({ bars: 32, fillBeats: null, feel: firstFeel.id, cues: true, repeats: true }, new Set(readStoredList(downvotesKey('setups')))),
      randomInt(...firstFeel.tempoRange),
    )
  })
  const [manualCount, setManualCount] = useState(0)
  const [upvoted, setUpvoted] = useState(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
  const canVote = useCanVote()
  const sessionControlRef = useRef(null)
  const feelLabel = SET_UP_FEELS.find((item) => item.id === phrase.feel).label

  // What the band plays on each beat of the phrase.
  const eventsByBeat = useMemo(() => {
    const byBeat = new Map()
    phrase.band.events.forEach((event) => {
      const beat = Math.floor(event.slot / 2)
      if (!byBeat.has(beat)) byBeat.set(beat, [])
      byBeat.get(beat).push(event)
    })
    return byBeat
  }, [phrase])

  useEffect(() => {
    rememberInHistory('setups', phrase.key)
  }, [phrase.key])

  function generate(next = {}) {
    const feelChoice = next.feel ?? feel
    // With "All", a feel drawn by weight (mostly swing), at its own tempos.
    const allFeel = feelChoice === 'all' ? pickWeightedFeel() : null
    const options = {
      bars: next.bars ?? bars,
      fillBeats: next.fillBeats !== undefined ? next.fillBeats : fillBeats,
      feel: allFeel?.id ?? feelChoice,
      cues: next.cues ?? cues,
      repeats: next.repeats ?? repeats,
    }
    const range = allFeel?.tempoRange ?? next.tempoRange ?? tempoRange
    setPhrase(withBand(getRandomSetUpPhrase(options, downvotedRef.current), randomInt(...range)))
    // The new piece starts at the top, and the chart waits for its first beat.
    playClockRef.current = null
    setUpvoted(null)
  }

  // A piece picked by hand mid-session always starts from the top: the
  // session stops and counts the new piece in.
  function generateByHand(next) {
    generate(next)
    setManualCount((count) => count + 1)
    sessionControlRef.current?.restart()
  }

  function updateTempoRange(nextRange) {
    setTempoRange(nextRange)
    setPhrase((current) => ({ ...current, tempo: clamp(current.tempo, nextRange[0], nextRange[1]) }))
  }

  // One bus for the band on the session's audio context, with the sampled
  // piano loading into it the first time the band plays.
  function bandBus(ctx) {
    if (bandBusRef.current?.ctx !== ctx) {
      const out = ctx.createDynamicsCompressor()
      out.threshold.value = -12
      out.ratio.value = 3
      out.connect(ctx.destination)
      const piano = createPianoSampler(ctx, out)
      piano.load()
      bandBusRef.current = { ctx, out, piano }
    }
    return bandBusRef.current
  }

  // Each event where it's written, an & swung to the last third of the beat.
  function playBand(ctx, time, beatInCycle, beatSeconds) {
    // Where the piece started on the audio clock, for the chart to follow.
    playClockRef.current = { ctx, start: time - beatInCycle * beatSeconds, beatSeconds }
    if (band === 'off') return
    const events = eventsByBeat.get(beatInCycle)
    if (!events) return
    const { out, piano } = bandBus(ctx)
    const swing = phrase.feel === 'swing' ? 2 / 3 : 1 / 2
    events.forEach((event) => {
      if (band === 'horns' && event.instrument !== 'horns') return
      const at = time + (event.slot % 2 === 0 ? 0 : swing) * beatSeconds
      const written = (event.slots / 2) * beatSeconds
      if (event.instrument === 'horns') {
        playHornHit(ctx, out, at, { midi: event.midi, long: !event.short, seconds: written, level: event.level })
      } else if (event.instrument === 'bass') {
        // Held for the full written length, then a short tail that just
        // overlaps the next note, the way a bassist's notes run into each
        // other without a whole beat of the last one under the new one.
        const release = Math.min(0.3, Math.max(0.08, written * 0.25))
        const duration = event.short ? beatSeconds * 0.3 : Math.max(0.05, written * 0.98)
        BASS_INSTRUMENTS.upright.play(ctx, out, { midi: event.midi[0], time: at, duration, release, velocity: 0.95 * event.level })
      } else {
        const duration = event.short ? beatSeconds * 0.35 : written * 0.95
        event.midi.forEach((midi) => {
          if (!piano.playAt(midi, 0.42 * event.level, at, duration)) {
            REFERENCE_INSTRUMENT.play(ctx, out, { midi, time: at, duration, velocity: 0.5 * event.level })
          }
        })
      }
    })
  }

  // While a session runs, the chart scrolls with the music and the board is
  // brought into view, so nobody has to touch the page to keep reading.
  function followMusic(isRunning) {
    window.cancelAnimationFrame(followFrameRef.current)
    if (!isRunning) {
      playClockRef.current = null
      return
    }
    boardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const frame = () => {
      const clock = playClockRef.current
      followRef.current?.scrollToBeat(clock ? (clock.ctx.currentTime - clock.start) / clock.beatSeconds : 0)
      followFrameRef.current = window.requestAnimationFrame(frame)
    }
    frame()
  }

  useEffect(() => () => window.cancelAnimationFrame(followFrameRef.current), [])

  function describe() {
    return { key: phrase.key, feel: phrase.feel, tempo: phrase.tempo }
  }

  function upvote() {
    sendFeedback('setups', { vote: 'up', ...describe() })
    setUpvoted(phrase)
  }

  function downvote() {
    sessionControlRef.current?.pause()
    setIsFeedbackOpen(true)
  }

  function submitDownvote({ tags, note }) {
    sendFeedback('setups', { vote: 'down', ...describe(), tags, note })
    downvotedRef.current.add(phrase.key)
    rememberDownvote('setups', phrase.key)

    setIsFeedbackOpen(false)
    setManualCount((count) => count + 1)
    if (sessionControlRef.current) {
      sessionControlRef.current.resume({ newFill: true })
    } else {
      generate()
    }
  }

  function cancelDownvote() {
    setIsFeedbackOpen(false)
    sessionControlRef.current?.resume()
  }

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Sight Reading</h1>

        <div className="sticking-toolbar">
          <div className="control-card">
            <span className="control-label">Feel</span>
            <ChoiceChips items={SET_UP_FEEL_OPTIONS} isActive={(item) => item.id === feel} onPick={(item) => {
              setFeel(item.id)
              if (item.tempoRange) setTempoRange(item.tempoRange)
              generateByHand({ feel: item.id, tempoRange: item.tempoRange })
            }} />
          </div>

          <div className="control-card">
            <span className="control-label">Length</span>
            <ChoiceChips items={SET_UP_LENGTH_OPTIONS} isActive={(item) => item.count === bars} onPick={(item) => {
              setBars(item.count)
              generateByHand({ bars: item.count })
            }} />
          </div>

          <div className="control-card">
            <span className="control-label">Fill Length</span>
            <ChoiceChips items={SET_UP_FILL_LENGTHS} isActive={(item) => item.beats === fillBeats} onPick={(item) => {
              setFillBeats(item.beats)
              generateByHand({ fillBeats: item.beats })
            }} />
          </div>

          <div className="control-card">
            <span className="control-label">Rhythm Cues</span>
            <ChoiceChips items={SET_UP_CUE_OPTIONS} isActive={(item) => item.on === cues} onPick={(item) => {
              setCues(item.on)
              generateByHand({ cues: item.on })
            }} />
          </div>

          <div className="control-card">
            <span className="control-label">Repeats</span>
            <ChoiceChips items={SET_UP_CUE_OPTIONS} isActive={(item) => item.on === repeats} onPick={(item) => {
              setRepeats(item.on)
              generateByHand({ repeats: item.on })
            }} />
          </div>

          <div className="control-card">
            <span className="control-label">Band</span>
            <ChoiceChips items={SET_UP_BAND_OPTIONS} isActive={(item) => item.id === band} onPick={(item) => setBand(item.id)} />
          </div>

          <div className="control-card">
            <span className="control-label">Click</span>
            <ChoiceChips items={SET_UP_CUE_OPTIONS} isActive={(item) => item.on === click} onPick={(item) => setClick(item.on)} />
          </div>

          <div className="control-card">
            <label className="control-label" htmlFor="set-ups-tempo-range">Tempo Range</label>
            {feel === 'all' ? (
              <div className="range-value">Set by each feel</div>
            ) : (
              <>
                <div className="range-value">{tempoRange[0]}–{tempoRange[1]} BPM</div>
                <TempoRangeSlider id="set-ups-tempo-range" value={tempoRange} onChange={updateTempoRange} />
              </>
            )}
          </div>
        </div>

        <PracticeSession
          itemName="phrase"
          practiceTool="sight-reading"
          tempo={phrase.tempo}
          cycleBars={phrase.performance.length}
          onNewItem={() => generate()}
          onBeat={playBand}
          click={click}
          manualFillCount={manualCount}
          controlRef={sessionControlRef}
          rotationOptions={SET_UP_ROTATION_OPTIONS}
          defaultRotation={PRACTICE_EVERY_CYCLE}
          onRunningChange={followMusic}
        />

        <div ref={boardRef} className="sticking-board surface-card set-ups-board">
          <ChartNotation
            key={phrase.key}
            followRef={followRef}
            end={phrase.end}
            sections={phrase.sections}
            label={`${feelLabel}, quarter note = ${phrase.tempo}. ${phrase.descriptions.join(' ')}`}
            fallback={phrase.descriptions.join(' ')}
            bars={phrase.bars}
            notes={phrase.notes}
            fills={phrase.fills}
            solos={phrase.solos}
            marks={phrase.marks}
            repeat={phrase.repeat}
            performance={phrase.performance}
            feel={feelLabel}
            tempo={phrase.tempo}
          />

          <div className="sticking-board-actions">
            {canVote ? (
              <>
                <button
                  className={`sticking-vote${upvoted === phrase ? ' is-active' : ''}`}
                  type="button"
                  disabled={upvoted === phrase}
                  onClick={upvote}
                  aria-label={upvoted === phrase ? 'Liked' : 'Thumbs up'}
                  title={upvoted === phrase ? 'Liked' : 'Thumbs up'}
                >
                  <ThumbIcon />
                </button>
                <button className="sticking-vote" type="button" onClick={downvote} aria-label="Thumbs down" title="Thumbs down">
                  <ThumbIcon down />
                </button>
              </>
            ) : null}
            <button className="primary-button" type="button" onClick={() => generateByHand()}>
              New Phrase
            </button>
          </div>
        </div>

        <GeneratorFeedbackDialog
          open={isFeedbackOpen}
          summary={phrase.descriptions.join(' ')}
          tags={SET_UP_FEEDBACK_TAGS}
          submitLabel="Log & New Phrase"
          onSubmit={submitDownvote}
          onCancel={cancelDownvote}
        />
      </section>
    </div>
  )
}

function BeatsPage() {
  return (
    <div style={{ ...pageShellStyle, maxWidth: '1320px' }}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)', marginBottom: '28px' }}>Beat Store</h1>

        <div className="embed-shell">
          <iframe
            src="https://player.beatstars.com/?storeId=152173"
            width="100%"
            height="900"
            style={{ width: '100%', maxWidth: '100%', minHeight: '70vh', border: 'none', display: 'block', borderRadius: '18px' }}
            title="BeatStars Store"
          ></iframe>
        </div>
      </section>
    </div>
  )
}

function VideoPage() {
  const [videos, setVideos] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    document.title = 'Video · Luke Markham'
    let cancelled = false

    fetch('/.netlify/functions/youtube-playlist')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.status))))
      .then((data) => {
        if (cancelled) return
        setVideos(data.videos)
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('fallback')
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(30px, 4vw, 44px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)', marginBottom: '28px' }}>Video</h1>

        {status === 'ready' ? (
          <div className="video-portfolio">
            <div className="video-grid">
              {videos.map((video) => (
                <article key={video.videoId} className="video-grid-card">
                  <a
                    href={`https://www.youtube.com/watch?v=${video.videoId}&list=${YOUTUBE_PLAYLIST_ID}`}
                    target="_blank"
                    rel="noreferrer"
                    className="video-grid-link"
                  >
                    <div className="video-grid-media">
                      <img className="video-thumb" src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`} alt="" loading="lazy" />
                      <span className="video-play-badge">Watch</span>
                    </div>
                    <div className="video-card-copy">
                      <span className="video-card-title">{video.title}</span>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </div>
        ) : null}

        {status === 'fallback' ? (
          <div className="embed-shell">
            <iframe
              src={buildYouTubePlaylistEmbedUrl(YOUTUBE_PLAYLIST_ID)}
              title="YouTube playlist"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="video-frame"
            ></iframe>
          </div>
        ) : null}
      </section>
    </div>
  )
}

function AudioPage() {
  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(30px, 4vw, 44px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)', marginBottom: '28px' }}>Audio</h1>

        <div className="embed-shell">
          <iframe
            title="Spotify playlist"
            src={`https://open.spotify.com/embed/playlist/${SPOTIFY_PLAYLIST_ID}?utm_source=generator&theme=0`}
            width="100%"
            height="720"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="audio-frame"
          ></iframe>
        </div>
      </section>
    </div>
  )
}

const CONFETTI_COLORS = ['#8f9d78', '#b88a5a', '#d4c7a1', '#f6edd8', '#7fbf7a', '#7f8b9b']

// Fires from whichever chord chip came back correct, so the celebration lands
// where the eye already is.
function ConfettiBurst({ trigger }) {
  const canvasRef = useRef(null)
  const frameRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!trigger || !canvas) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    const context = canvas.getContext('2d')
    const ratio = window.devicePixelRatio || 1
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    context.scale(ratio, ratio)

    // A hard mode clear lights the whole chart, so the burst comes from the
    // middle of everything that was named rather than from the first of it. A
    // single chip is its own first and last, and lands where it always did.
    const named = document.querySelectorAll('.ear-chord-result.is-correct')
    const first = named.length > 0 ? named[0].getBoundingClientRect() : null
    const last = named.length > 0 ? named[named.length - 1].getBoundingClientRect() : null
    const originX = first ? (first.left + last.right) / 2 : width / 2
    const originY = first ? (first.top + last.bottom) / 2 : height / 3

    const pieces = Array.from({ length: 90 }, () => {
      const angle = Math.random() * Math.PI * 2
      const speed = 3 + Math.random() * 7
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 4 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.4,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 0,
      }
    })

    const lifespan = 110
    const draw = () => {
      context.clearRect(0, 0, width, height)
      let alive = false
      pieces.forEach((piece) => {
        piece.life += 1
        const fade = 1 - piece.life / lifespan
        if (fade <= 0) return
        alive = true
        piece.vy += 0.28
        piece.vx *= 0.99
        piece.x += piece.vx
        piece.y += piece.vy
        piece.rotation += piece.spin
        context.save()
        context.globalAlpha = fade
        context.translate(piece.x, piece.y)
        context.rotate(piece.rotation)
        context.fillStyle = piece.color
        context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.62)
        context.restore()
      })
      frameRef.current = alive ? window.requestAnimationFrame(draw) : null
      if (!alive) context.clearRect(0, 0, width, height)
    }
    frameRef.current = window.requestAnimationFrame(draw)

    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
      context.clearRect(0, 0, width, height)
    }
  }, [trigger])

  return <canvas ref={canvasRef} className="ear-confetti" aria-hidden="true" />
}

const EAR_TRAINER_DEFAULT_LEVELS = { core: true, intermediate: true, advanced: true }
const EAR_TRAINER_DEFAULT_STYLES = { jazz: true, pop: true }

// Settled once at load rather than during a render, so nothing has to reach for
// the browser while React is deciding what the page looks like.
const MIDI_SUPPORTED = isMidiSupported()

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)]
}

function beatsPerChordFor(progression) {
  return progression.chords.length >= 6 ? 2 : 4
}

// A little tempo drift stops the ear from anchoring on one groove. It lives out
// here with the other rolls of the dice, away from anything React renders.
// Each question gets its own tempo from the chosen range.
function randomTempo(min, max) {
  const low = Math.min(min, max)
  return low + Math.floor(Math.random() * (Math.abs(max - min) + 1))
}

// The question as it sounded, for feedback: enough to rebuild it when the
// feedback is reviewed (format in netlify/lib/practiceFeedback.mjs).
function questionKey(question) {
  const chords = question.chords
    .map((chord) => [chord.numeral, chord.root, chord.quality, chord.secondary].filter((part) => part !== undefined).join('.'))
    .join(',')
  return [
    question.progression.id,
    question.key.pc,
    chords,
    question.blanks.join(','),
    `${question.instrumentId}/${question.bassId}/${question.pattern}`,
  ].join('|')
}

function formatAnswerSeconds(seconds) {
  return seconds < 60 ? `${seconds.toFixed(1)}s` : `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`
}

function describeChordResult(item) {
  if (item.status === 'correct') {
    return item.exact ? 'Correct — extension and all' : 'Correct — right function'
  }
  const label = qualityLabel(item.family, item.quality)
  if (item.status === 'rootOnly') return `Right root — it was a ${label}`
  if (item.status === 'quality') return `Right root, but it was a ${label}`
  if (item.status === 'missing') return 'Nothing typed'
  return `You typed ${item.typed}`
}

// A chord chip is a button when there is something to hear and a plain panel
// when there is not — a blank is never played through this, since hearing it
// on its own would be handing over the answer. It has a button of its own,
// which picks it out for the answer box instead of sounding it.
function ChordCard({ className, onPlay, children }) {
  if (!onPlay) return <div className={className}>{children}</div>
  return (
    <button
      className={`${className} is-clickable`}
      type="button"
      onClick={onPlay}
      title="Play this chord on its own"
    >
      {children}
    </button>
  )
}

function EarTrainerPage() {
  usePracticeLog('ear-training', useRecentActivity())
  const [levels, setLevels] = useSetting('ear-training', 'levels', EAR_TRAINER_DEFAULT_LEVELS)
  const [styles, setStyles] = useSetting('ear-training', 'styles', EAR_TRAINER_DEFAULT_STYLES)
  const [minTempo, setMinTempo] = useSetting('ear-training', 'minTempo', 75)
  const [maxTempo, setMaxTempo] = useSetting('ear-training', 'maxTempo', 100)
  const [varySounds, setVarySounds] = useSetting('ear-training', 'varySounds', true)
  const [instrumentId, setInstrumentId] = useSetting('ear-training', 'instrumentId', CHORD_INSTRUMENTS[0].id, (id) => CHORD_INSTRUMENTS.some((item) => item.id === id))
  const [useRandomKey, setUseRandomKey] = useSetting('ear-training', 'useRandomKey', true)
  const [playReference, setPlayReference] = useSetting('ear-training', 'playReference', true)
  const [loopPlayback, setLoopPlayback] = useSetting('ear-training', 'loopPlayback', true)
  const [drums, setDrums] = useSetting('ear-training', 'drums', true)
  const [showKey, setShowKey] = useSetting('ear-training', 'showKey', true)
  const [showRoman, setShowRoman] = useSetting('ear-training', 'showRoman', true)
  // Hard mode leaves nothing on the page: the key centre sounds, the changes go
  // round, and every chord in them is a blank to be named.
  const [hardMode, setHardMode] = useSetting('ear-training', 'hardMode', true)
  const [question, setQuestion] = useState(null)
  // A draft per blank, kept against the chord's place in the progression. One
  // blank or all of them is only a difference in how many keys this has, so the
  // chart, the answer box and the grading read the same shape either way.
  const [answers, setAnswers] = useState({})
  const [selected, setSelected] = useState(0)
  const [results, setResults] = useState(null)
  const [revealed, setRevealed] = useState(false)
  const [activeChordIndex, setActiveChordIndex] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [celebration, setCelebration] = useState(0)
  const [history, setHistory] = useState([])
  // Every answer graded this session. The Recent list keeps only the last ten,
  // so it is this that the session score is out of — otherwise the eleventh
  // answer starts dividing by a total that has stopped growing.
  const [answered, setAnswered] = useState(0)
  const [bonuses, setBonuses] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [sessionPoints, setSessionPoints] = useState(0)
  // How long the last answer took, from the first sound of the chord asked
  // about (all of them, in hard mode) to Check.
  const [answerSeconds, setAnswerSeconds] = useState(null)
  // What this person misses comes up more, what they name quickly less.
  const answerStats = useAnswerStats('ear-training')
  const answerTimer = useAnswerTimer()
  // Votes on the question once its answer is up, like the drum generators'.
  const [upvoted, setUpvoted] = useState(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false)
  const canVote = useCanVote()
  const [midi, setMidi] = useState({ status: MIDI_SUPPORTED ? 'idle' : 'unsupported', devices: [], error: null })
  // What is under the fingers now, what the notes played add up to, and which
  // chord on the chart they were played at — the readings on offer belong to
  // that slot, and must not still be there to be taken once it has moved on.
  const [played, setPlayed] = useState({ held: [], heard: null, slot: null })
  const midiRef = useRef(null)
  // A pedal is for sustaining, so it only moves things along once there is
  // something to move on from — a chord played since the last time it did.
  const pedalArmedRef = useRef(false)
  // One live voice per key that is down, so a note can be let go of.
  const liveVoicesRef = useRef(new Map())
  // The MIDI callbacks are made once, when the keyboard is connected, so they
  // read the question as it stands now off a ref rather than off the render
  // they happened to be created in.
  const liveRef = useRef({ key: null, slot: 0, locked: true, advance: () => {} })
  const engineRef = useRef(null)
  const playTimeoutRef = useRef(null)
  // What the loop is waiting to play next, kept so a pause can drop the timer
  // and a resume can put it back against the clock as it stands then.
  const pendingRepeatRef = useRef(null)
  const frameRef = useRef(null)
  const loopRef = useRef({ enabled: true, answered: false })
  const passesRef = useRef([])
  const currentQuestionRef = useRef(null)
  const answerInputRef = useRef(null)

  const pool = useMemo(
    () => progressions.filter((item) => levels[item.level] && styles[styleOf(item)] !== false),
    [levels, styles],
  )

  useEffect(() => {
    return () => {
      if (playTimeoutRef.current) window.clearTimeout(playTimeoutRef.current)
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
      if (engineRef.current) engineRef.current.close()
      // Live voices need no unwinding of their own: closing the context takes
      // the whole graph, monitor bus and all, with it.
      if (midiRef.current) midiRef.current.close()
    }
  }, [])

  // What you play, in the stock piano, on a bus of its own. Not the question's
  // instrument: hearing your guess in the same voice as the chord you are
  // guessing about is halfway to being told.
  function soundLiveNote({ note, on, velocity }) {
    const engine = engineRef.current
    const voices = liveVoicesRef.current
    // Pausing suspends the audio clock, and a note started against a stopped
    // clock would sit silent until the clock ran again and then all arrive at
    // once. Nothing sounds until the question does.
    if (!engine || engine.ctx.state !== 'running') return
    voices.get(note)?.release()
    if (!on) {
      voices.delete(note)
      return
    }
    voices.set(note, playLiveNote(engine, note, velocity))
  }

  // Web MIDI asks the user for permission, so the request has to come from
  // something they did. Once granted it is remembered for the origin, and the
  // next visit connects on the first press without a prompt.
  async function connectMidiKeyboard() {
    if (!MIDI_SUPPORTED || midi.status === 'connecting' || midi.status === 'ready') return
    setMidi((previous) => ({ ...previous, status: 'connecting', error: null }))
    try {
      // The connect button is the user gesture the audio clock needs, so the
      // engine is started here rather than on the first note. Sounding a key
      // is then synchronous, which is the only way it lands in time.
      await getEngine()
      const connection = await connectMidi({
        onNote: soundLiveNote,
        onChord: ({ chord, held }) => {
          const live = liveRef.current
          const heard = live.key && chord.length > 0 ? recogniseChord(chord, live.key) : null
          setPlayed({ held, heard, slot: live.slot })
          // Held is the authority on whether anything is down, so a note-off
          // that never arrived cannot leave the loop ducked for good.
          engineRef.current?.duckPhrases(held.length > 0)
          if (!heard || live.locked) return
          pedalArmedRef.current = true
          setAnswers((previous) => ({ ...previous, [live.slot]: heard.symbol }))
        },
        onSustain: (down) => {
          if (!down) return
          // Once the answer is up the pedal is the way to the next question,
          // and nothing needs to have been played for that.
          if (!pedalArmedRef.current && !liveRef.current.locked) return
          pedalArmedRef.current = false
          liveRef.current.advance()
        },
        onDevices: (devices) => setMidi((previous) => ({ ...previous, devices })),
        onError: (error) => setMidi((previous) => ({ ...previous, error: String(error?.message ?? error) })),
      })
      midiRef.current = connection
      setMidi({ status: 'ready', devices: connection.devices, error: null })
    } catch (error) {
      // A refused permission and a browser that cannot do this at all land in
      // the same place: there is no keyboard, and the box still takes typing.
      setMidi({ status: 'denied', devices: [], error: String(error?.message ?? error) })
    }
  }

  async function getEngine() {
    if (!engineRef.current) {
      engineRef.current = createEngine()
    }
    await engineRef.current.ensure()
    return engineRef.current
  }

  // The chart follows the audio clock: whichever scheduled pass is sounding
  // right now decides which chip is lit.
  function trackHighlight() {
    const engine = engineRef.current
    if (!engine) return
    const now = engine.ctx.currentTime
    passesRef.current = passesRef.current.filter((pass) => now < pass.startTime + pass.length)
    if (passesRef.current.length === 0) {
      setActiveChordIndex(null)
      setPlaying(false)
      frameRef.current = null
      return
    }
    const pass = passesRef.current.find((item) => now >= item.startTime)
    if (pass) {
      const elapsed = now - pass.startTime
      const segment = pass.timeline.find((item) => elapsed >= item.start && elapsed < item.end)
      setActiveChordIndex(segment ? segment.index : null)
    }
    frameRef.current = window.requestAnimationFrame(trackHighlight)
  }

  // The tonic reference is a way in to the key, so it plays once at the top of
  // a question rather than on every time round the loop.
  function schedulePass(target, tempoScale, isLoopPass, at) {
    const engine = engineRef.current
    if (!engine) return
    const chordInstrument =
      CHORD_INSTRUMENTS.find((item) => item.id === target.instrumentId) ?? CHORD_INSTRUMENTS[0]
    const bassInstrument = BASS_INSTRUMENTS[target.bassId]
    const withReference = target.playReference && !isLoopPass
    const arrangement =
      tempoScale === 1
        ? (withReference ? target.arrangement : target.loopArrangement)
        : buildArrangement({
            chords: target.chords,
            key: target.key,
            tonic: target.progression.tonic,
            tempo: target.tempo * tempoScale,
            beatsPerChord: target.beatsPerChord,
            pattern: target.pattern,
            playReference: withReference,
            drums: target.drums,
          })

    const { startTime } = playArrangement(engine, arrangement, chordInstrument, bassInstrument, at)
    passesRef.current.push({
      startTime,
      timeline: arrangement.timeline,
      length: arrangement.loopLength,
    })
    if (!frameRef.current) {
      frameRef.current = window.requestAnimationFrame(trackHighlight)
    }

    // Queue the repeat before this pass ends and pin it to the exact bar line,
    // so the loop carries straight on rather than pausing for a fresh count-in.
    pendingRepeatRef.current = { target, tempoScale, boundary: startTime + arrangement.loopLength }
    armRepeat()
  }

  // The repeat is a wall-clock timer pointing at a moment on the audio clock,
  // so it has to be measured against that clock every time it is set — after a
  // pause the two are further apart than they were.
  function armRepeat() {
    const engine = engineRef.current
    const pending = pendingRepeatRef.current
    if (!engine || !pending) return
    if (playTimeoutRef.current) window.clearTimeout(playTimeoutRef.current)
    playTimeoutRef.current = window.setTimeout(() => {
      const { enabled, answered } = loopRef.current
      if (!enabled || answered || currentQuestionRef.current !== pending.target) return
      schedulePass(pending.target, pending.tempoScale, true, pending.boundary)
    }, Math.max(0, pending.boundary - 0.35 - engine.ctx.currentTime) * 1000)
  }

  // Every voice is scheduled ahead on the audio clock and cannot be taken back,
  // so pausing means stopping that clock: the notes still to sound stay where
  // they are relative to it, and the chart, which reads the same clock, holds
  // its place with them.
  async function togglePause() {
    const engine = engineRef.current
    if (!engine || !playing) return
    if (paused) {
      await engine.ctx.resume()
      setPaused(false)
      answerTimer.resume()
      if (!frameRef.current) frameRef.current = window.requestAnimationFrame(trackHighlight)
      armRepeat()
      return
    }
    if (playTimeoutRef.current) window.clearTimeout(playTimeoutRef.current)
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
    playTimeoutRef.current = null
    frameRef.current = null
    await engine.ctx.suspend()
    answerTimer.pause()
    setPaused(true)
  }

  // One chord on its own, lifted out of the pass the question is playing: the
  // same voicing and the same rhythm it has in the progression, so clicking a
  // chip is a closer listen rather than a different arrangement of it.
  async function playChordAlone(index) {
    if (!question) return
    const source = index === -1 ? question.arrangement : question.loopArrangement
    const slot = source.timeline.find((item) => item.index === index)
    if (!slot) return
    const events = source.events
      .filter((event) => event.kind !== 'drum' && event.time >= slot.start - 0.001 && event.time < slot.end - 0.001)
      .map((event) => ({ ...event, time: event.time - slot.start }))
    if (events.length === 0) return
    const engine = await getEngine()
    stopPlayback()
    const chordInstrument =
      CHORD_INSTRUMENTS.find((item) => item.id === question.instrumentId) ?? CHORD_INSTRUMENTS[0]
    const span = slot.end - slot.start
    const single = { events, duration: span + 1.2 }
    const { startTime } = playArrangement(
      engine, single, chordInstrument, BASS_INSTRUMENTS[question.bassId], null,
    )
    // The chip that was clicked is the one that lights, whatever its place in
    // the progression the slice came from.
    passesRef.current.push({ startTime, timeline: [{ index, start: 0, end: span }], length: span })
    setPlaying(true)
    if (!frameRef.current) frameRef.current = window.requestAnimationFrame(trackHighlight)
  }

  async function playQuestion(target, tempoScale = 1) {
    if (!target) return
    await getEngine()
    stopPlayback()
    schedulePass(target, tempoScale, false, null)
    setPlaying(true)
  }

  function stopPlayback() {
    if (playTimeoutRef.current) window.clearTimeout(playTimeoutRef.current)
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current)
    playTimeoutRef.current = null
    frameRef.current = null
    pendingRepeatRef.current = null
    if (engineRef.current) {
      // Cutting a phrase short is a quick fade on the audio clock, which only
      // runs once that clock does — so a paused engine is started again first.
      if (engineRef.current.ctx.state === 'suspended') engineRef.current.ctx.resume()
      engineRef.current.stopAll()
    }
    passesRef.current = []
    setActiveChordIndex(null)
    setPlaying(false)
    setPaused(false)
  }

  // The MIDI is the loop pass: the progression itself, without the tonic
  // reference that is only there to set up the question.
  function downloadMidi() {
    if (!question) return
    const chordInstrument =
      CHORD_INSTRUMENTS.find((item) => item.id === question.instrumentId) ?? CHORD_INSTRUMENTS[0]
    const bytes = arrangementToMidi({
      arrangement: question.loopArrangement,
      tempo: question.tempo,
      name: `${question.progression.name} in ${question.key.label}`,
      chordProgram: chordInstrument.gm,
      bassProgram: BASS_INSTRUMENTS[question.bassId].gm,
    })
    const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }))
    const link = document.createElement('a')
    link.href = url
    link.download = midiFilename(question.progression.name, question.key.label)
    document.body.appendChild(link)
    link.click()
    link.remove()
    // Revoked on a timer rather than straight away, which some browsers treat
    // as cancelling the download they have only just been handed.
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  async function startQuestion() {
    if (pool.length === 0) return

    // Never ask the same progression twice in a row unless it is the only one
    // left. Which one comes up leans on this person's record with each.
    const candidates = pool.filter((item) => !question || item.id !== question.progression.id)
    const record = answerStats.items
    const typicalProgression = typicalAnswerTime(record, 'p:')
    const progression = pickByWeight(
      candidates.length > 0 ? candidates : pool,
      (item) => answerWeight(record[`p:${item.id}`], typicalProgression),
    )
    // Spelling and the printed label both depend on whether the progression is
    // major or minor, so the key is resolved against the progression's tonic.
    const key = keyForMode(useRandomKey ? pickRandom(KEYS) : KEYS[0], progression.tonic)
    const chordInstrument = varySounds
      ? pickRandom(CHORD_INSTRUMENTS)
      : CHORD_INSTRUMENTS.find((item) => item.id === instrumentId) ?? CHORD_INSTRUMENTS[0]
    // Each chord instrument names the basses that suit it rather than one, so
    // the same Rhodes can come back under a different rhythm section.
    const bassId = varySounds ? pickRandom(chordInstrument.bass) : chordInstrument.bass[0]
    const pattern = varySounds ? pickRandom(PATTERNS).id : 'block'
    const questionTempo = randomTempo(minTempo, maxTempo)
    const beatsPerChord = beatsPerChordFor(progression)
    // With every chord hidden the tonic is the only way into the key, so hard
    // mode sounds it whether or not the toggle asked for it.
    const withReference = playReference || hardMode
    // Extensions are re-rolled per question, so the same changes arrive in a
    // different colour each time. Everything downstream — chart, audio and
    // grading — reads this array rather than the progression's written chords.
    const chords = shadeProgression(progression)

    const next = {
      progression,
      chords,
      key,
      blanks: hardMode
        ? chords.map((_, index) => index)
        : [pickByWeight(chords.map((_, index) => index), (index) => (
          answerWeight(record[`c:${progression.id}:${index}`], typicalAnswerTime(record, 'c:'))
        ))],
      instrumentId: chordInstrument.id,
      bassId,
      pattern,
      tempo: questionTempo,
      beatsPerChord,
      playReference: withReference,
      drums,
      arrangement: buildArrangement({
        chords,
        key,
        tonic: progression.tonic,
        tempo: questionTempo,
        beatsPerChord,
        pattern,
        playReference: withReference,
        drums,
      }),
      loopArrangement: buildArrangement({
        chords,
        key,
        tonic: progression.tonic,
        tempo: questionTempo,
        beatsPerChord,
        pattern,
        playReference: false,
        drums,
      }),
    }

    currentQuestionRef.current = next

    setQuestion(next)
    setAnswers({})
    setPlayed({ held: [], heard: null, slot: null })
    setSelected(next.blanks[0])
    setResults(null)
    setRevealed(false)
    setAnswerSeconds(null)
    await playQuestion(next)
    // The clock starts when the chord asked about first sounds, so a long
    // progression or the tonic reference doesn't count against the answer.
    const engine = engineRef.current
    const firstPass = passesRef.current[0]
    const slot = next.arrangement.timeline.find((item) => item.index === next.blanks[0])
    answerTimer.start(engine && firstPass && slot
      ? (firstPass.startTime + slot.start - engine.ctx.currentTime) * 1000
      : 0)
    if (answerInputRef.current) answerInputRef.current.focus()
  }

  // Each blank is a chord of that progression answered right or wrong, and
  // the question as a whole counts for the progression: right only when every
  // blank was. Only a one-blank question times its chord.
  function recordAnswers(graded, seconds) {
    const id = question.progression.id
    answerStats.record([
      ...graded.map((item) => ({
        item: `c:${id}:${item.index}`,
        correct: item.status === 'correct',
        seconds: graded.length === 1 ? seconds : null,
      })),
      { item: `p:${id}`, correct: graded.every((item) => item.status === 'correct'), seconds },
    ])
  }

  function submitAnswer() {
    if (!question || results || revealed || !hasDraft) return

    // Each blank is graded on its own rather than as one line of chords, so a
    // space in "E maj7" stays one answer and a slot left empty costs only
    // itself instead of pushing every chord after it out of step.
    const graded = question.blanks.map((index) => ({
      index,
      ...gradeAnswer(answers[index] ?? '', [question.chords[index]], question.key).results[0],
    }))
    stopPlayback()
    setResults(graded)
    const seconds = answerTimer.stop()
    setAnswerSeconds(seconds)
    recordAnswers(graded, seconds)

    const points = graded.reduce((sum, item) => sum + item.points, 0)
    const exact = graded.filter((item) => item.exact).length
    // A streak is chords running that named what the chord does; a revealed
    // answer breaks it just as a wrong one does. A hard mode question can
    // carry it several chords further, or break it partway through.
    let nextStreak = streak
    let best = bestStreak
    graded.forEach((item) => {
      nextStreak = item.status === 'correct' ? nextStreak + 1 : 0
      best = Math.max(best, nextStreak)
    })
    setStreak(nextStreak)
    setBestStreak(best)
    setSessionPoints((previous) => previous + points)
    setAnswered((previous) => previous + graded.length)
    if (graded.every((item) => item.status === 'correct')) {
      setCelebration((previous) => previous + 1)
    }
    if (exact > 0) {
      setBonuses((previous) => previous + exact)
    }
    // Checking with the mouse moves focus to the button, which is then
    // disabled — putting it back keeps Enter working for the next question.
    if (answerInputRef.current) answerInputRef.current.focus()
    setHistory((previous) => [
      ...graded.map((item, order) => {
        const chord = question.chords[item.index]
        return {
          id: Date.now() + order,
          name: question.progression.name,
          chord: showKey ? chordSymbol(chord, question.key) : romanLabel(chord),
          keyLabel: question.key.label,
          points: item.points,
          seconds: graded.length === 1 ? seconds : null,
        }
      }),
      ...previous,
    ].slice(0, 10))
  }

  // What Enter does, and what the sustain pedal does: walk on to the next chord
  // still waiting for a name, check the answer once none are, and once the
  // answer is up, go again.
  function advanceOrSubmit() {
    if (showAnswerKey) {
      startQuestion()
      return
    }
    const next = question
      ? question.blanks.find((index) => index !== selected && (answers[index] ?? '').trim() === '')
      : undefined
    if (next === undefined) submitAnswer()
    else setSelected(next)
  }

  function describeQuestion() {
    return {
      key: questionKey(question),
      tempo: question.tempo,
      ...(results && {
        answers: results.map((item) => ({ index: item.index, typed: item.typed ?? null, status: item.status, points: item.points })),
      }),
    }
  }

  function upvote() {
    sendFeedback('ear-training', { vote: 'up', ...describeQuestion() })
    setUpvoted(question)
  }

  function submitDownvote({ tags, note }) {
    sendFeedback('ear-training', { vote: 'down', ...describeQuestion(), tags, note })
    setIsFeedbackOpen(false)
  }

  function toggleLevel(levelId) {
    setLevels((previous) => {
      const next = { ...previous, [levelId]: !previous[levelId] }
      // Leaving every level off would leave nothing to ask.
      return Object.values(next).some(Boolean) ? next : previous
    })
  }

  function toggleStyle(styleId) {
    setStyles((previous) => {
      const next = { ...EAR_TRAINER_DEFAULT_STYLES, ...previous, [styleId]: previous[styleId] === false }
      return Object.values(next).some(Boolean) ? next : previous
    })
  }

  // Both spellings are always graded; this only says which one the chart is
  // showing, so the example matches what is in front of you.
  const answerHint = showRoman && showKey ? 'V7 or G7' : (showRoman ? 'V7' : 'G7')
  const activeInstrument = question
    ? CHORD_INSTRUMENTS.find((item) => item.id === question.instrumentId)
    : null
  const activePattern = question ? PATTERNS.find((item) => item.id === question.pattern) : null
  const showAnswerKey = revealed || Boolean(results)
  // More than one blank is what makes a question hard mode, whatever the toggle
  // has been moved to since it was dealt.
  const manyBlanks = Boolean(question) && question.blanks.length > 1
  const hasDraft = Boolean(question)
    && question.blanks.some((index) => (answers[index] ?? '').trim() !== '')

  // The loop is scheduled from a timer, so it reads the live settings off a ref.
  useEffect(() => {
    loopRef.current = { enabled: loopPlayback, answered: showAnswerKey }
  }, [loopPlayback, showAnswerKey])

  // No dependency list: everything the keyboard needs to know changes on
  // ordinary renders, and it needs the latest of all of it.
  useEffect(() => {
    liveRef.current = {
      key: question ? question.key : null,
      slot: selected,
      // Once the answer is up there is nothing to fill in, so a chord played
      // then is just someone playing along.
      locked: showAnswerKey || !question,
      advance: advanceOrSubmit,
    }
  })

  return (
    // Padding is set here rather than in the stylesheet because the shared page
    // style is inline, and a class cannot outrank it.
    <div
      style={{ ...pageShellStyle, maxWidth: '1340px', padding: '12px clamp(14px, 2.5vw, 30px) 16px' }}
      className="ear-shell"
    >
      <SiteNav />
      <ConfettiBurst trigger={celebration} />
      {question ? (
        <GeneratorFeedbackDialog
          open={isFeedbackOpen}
          summary={`${question.progression.name} in ${question.key.label}: ${question.chords.map((chord) => `${romanLabel(chord)} (${chordSymbol(chord, question.key)})`).join(' – ')}`}
          tags={EAR_TRAINER_FEEDBACK_TAGS}
          submitLabel="Log Feedback"
          onSubmit={submitDownvote}
          onCancel={() => setIsFeedbackOpen(false)}
        />
      ) : null}

      <section className="surface-panel ear-panel">
        <div className="ear-topbar">
          <h1 className="ear-title">Progression Ear Trainer</h1>
          <div className="ear-level-chips">
            {PROGRESSION_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                className={`ear-level-chip${styles[style.id] !== false ? ' is-active' : ''}`}
                onClick={() => toggleStyle(style.id)}
                aria-pressed={styles[style.id] !== false}
              >
                {style.label}
              </button>
            ))}
            <span className="ear-chip-divider" aria-hidden="true" />
            {PROGRESSION_LEVELS.map((level) => (
              <button
                key={level.id}
                type="button"
                className={`ear-level-chip${levels[level.id] ? ' is-active' : ''}`}
                onClick={() => toggleLevel(level.id)}
                aria-pressed={levels[level.id]}
              >
                {level.label}
              </button>
            ))}
            <span className="ear-pool-count">{pool.length} in the pool</span>
          </div>
        </div>

        <div className="ear-layout">
          <div className="ear-main">
            <div className="ear-toolbar">
              <div className="control-card">
                <label className="control-label" htmlFor="ear-tempo-min">Tempo</label>
                <div className="range-value">
                  {Math.min(minTempo, maxTempo) === Math.max(minTempo, maxTempo)
                    ? minTempo
                    : `${Math.min(minTempo, maxTempo)}–${Math.max(minTempo, maxTempo)}`} BPM
                </div>
                <input
                  id="ear-tempo-min"
                  className="range-input"
                  type="range"
                  min="50"
                  max="140"
                  step="1"
                  value={minTempo}
                  aria-label="Slowest tempo"
                  onChange={(event) => setMinTempo(Number(event.target.value))}
                />
                <input
                  className="range-input"
                  type="range"
                  min="50"
                  max="140"
                  step="1"
                  value={maxTempo}
                  aria-label="Fastest tempo"
                  onChange={(event) => setMaxTempo(Number(event.target.value))}
                />
              </div>

              <div className="control-card">
                <label className="control-label" htmlFor="ear-instrument">Instrument</label>
                <select
                  id="ear-instrument"
                  className="control-input ear-select"
                  value={varySounds ? 'random' : instrumentId}
                  disabled={varySounds}
                  onChange={(event) => setInstrumentId(event.target.value)}
                >
                  {varySounds ? <option value="random">Random each question</option> : null}
                  {CHORD_INSTRUMENTS.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>

              <div className="control-card ear-options-card">
                {[
                  ['New sound each question', varySounds, setVarySounds],
                  ['Random key', useRandomKey, setUseRandomKey],
                  // Hard mode needs the tonic, so it holds this on and says so
                  // by showing it ticked rather than by quietly overriding it.
                  ['Play tonic first', playReference || hardMode, setPlayReference, hardMode],
                  ['Loop until answered', loopPlayback, setLoopPlayback],
                  ['Drums', drums, setDrums],
                  ['Show roman numerals', showRoman, (next) => {
                    setShowRoman(next)
                    if (!next) setShowKey(true)
                  }],
                  ['Show chord names', showKey, (next) => {
                    setShowKey(next)
                    if (!next) setShowRoman(true)
                  }],
                  ['Hard mode — hide every chord', hardMode, setHardMode],
                ].map(([label, checked, set, locked]) => (
                  <label
                    className={`toggle-control${locked ? ' is-locked' : ''}`}
                    key={label}
                    title={locked ? 'Hard mode plays the key centre every question' : undefined}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={Boolean(locked)}
                      onChange={(event) => set(event.target.checked)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="ear-transport">
              <button className="primary-button" type="button" onClick={startQuestion} disabled={pool.length === 0}>
                {question ? 'Next' : 'Start'}
              </button>
              <button className="secondary-button" type="button" onClick={() => playQuestion(question)} disabled={!question}>
                Replay
              </button>
              <button className="secondary-button" type="button" onClick={() => playQuestion(question, 0.72)} disabled={!question}>
                Slower
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={togglePause}
                disabled={!playing}
              >
                {paused ? 'Resume' : 'Pause'}
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  stopPlayback()
                  setRevealed(true)
                  setStreak(0)
                  answerTimer.stop()
                  recordAnswers(question.blanks.map((index) => ({ index, status: 'revealed' })), null)
                }}
                disabled={!question || showAnswerKey}
              >
                Reveal
              </button>
              <button
                className="secondary-button"
                type="button"
                onClick={downloadMidi}
                disabled={!question || !showAnswerKey}
                title={showAnswerKey ? 'Save this progression as a MIDI file' : 'Answer the question first'}
              >
                MIDI
              </button>
            </div>

            <div className="surface-card ear-stage">
              {!question ? (
                <p className="ear-stage-empty">
                  Press Start.
                </p>
              ) : (
                <>
                  <div className="ear-question-meta">
                    <span>{question.key.label}</span>
                    <span>{activeInstrument?.name}</span>
                    <span>{BASS_INSTRUMENTS[question.bassId]?.name}</span>
                    <span>{activePattern?.name}</span>
                    <span>{question.tempo} BPM</span>
                  </div>

                  <div className={`ear-answer-grid${showRoman ? '' : ' is-symbol-lead'}`}>
                    {question.arrangement.reference ? (
                      <ChordCard
                        className={`ear-chord-result is-reference${activeChordIndex === -1 ? ' is-playing' : ''}`}
                        onPlay={() => playChordAlone(-1)}
                      >
                        {showRoman ? (
                          <span className="ear-chord-roman">
                            {romanLabel(question.arrangement.reference)}
                          </span>
                        ) : null}
                        {showKey ? (
                          <span className="ear-chord-symbol">
                            {chordSymbol(question.arrangement.reference, question.key)}
                          </span>
                        ) : null}
                        <span className="ear-chord-note">Key centre</span>
                      </ChordCard>
                    ) : null}

                    {question.chords.map((chord, index) => {
                      const isBlank = question.blanks.includes(index)
                      const isSounding = activeChordIndex === index ? ' is-playing' : ''
                      const roman = romanLabel(chord)
                      const graded = results ? results.find((item) => item.index === index) : null

                      if (!isBlank) {
                        return (
                          <ChordCard
                            className={`ear-chord-result is-given${isSounding}`}
                            onPlay={() => playChordAlone(index)}
                            key={`${roman}-${index}`}
                          >
                            {showRoman ? <span className="ear-chord-roman">{roman}</span> : null}
                            {showKey ? (
                              <span className="ear-chord-symbol">{chordSymbol(chord, question.key)}</span>
                            ) : null}
                            {chord.secondary && showRoman ? (
                              <span className="ear-chord-secondary">V/{chord.secondary}</span>
                            ) : null}
                          </ChordCard>
                        )
                      }

                      if (!showAnswerKey) {
                        // The blank still will not play — hearing it alone
                        // would be a closer listen than the question is asking
                        // for — but it does say which chord the answer box is
                        // pointing at, which is the only way round a chart
                        // where every chip is a blank.
                        const draft = (answers[index] ?? '').trim()
                        const isSelected = manyBlanks && selected === index
                        return (
                          <button
                            className={`ear-chord-result is-blank is-clickable${isSounding}${isSelected ? ' is-selected' : ''}`}
                            type="button"
                            key={`blank-${index}`}
                            onClick={() => {
                              setSelected(index)
                              if (answerInputRef.current) answerInputRef.current.focus()
                            }}
                            title="Answer this chord"
                          >
                            <span className={`ear-chord-roman${draft ? ' is-draft' : ''}`}>
                              {draft || '?'}
                            </span>
                            <span className="ear-chord-note">
                              {manyBlanks ? `Chord ${index + 1}` : 'Name this chord'}
                            </span>
                          </button>
                        )
                      }

                      return (
                        <ChordCard
                          className={`ear-chord-result is-${graded ? graded.status : 'revealed'}${isSounding}`}
                          onPlay={() => playChordAlone(index)}
                          key={`answer-${index}`}
                        >
                          {showRoman ? <span className="ear-chord-roman">{roman}</span> : null}
                          {showKey ? (
                            <span className="ear-chord-symbol">{chordSymbol(chord, question.key)}</span>
                          ) : null}
                          {chord.secondary && showRoman ? (
                            <span className="ear-chord-secondary">V/{chord.secondary}</span>
                          ) : null}
                          <span className="ear-chord-note">
                            {graded ? describeChordResult(graded) : 'Revealed'}
                          </span>
                          {graded && graded.points > 0 ? (
                            <span className={`ear-chord-gain is-p${graded.points}`} aria-hidden="true">
                              {`+${graded.points}`}
                            </span>
                          ) : null}
                        </ChordCard>
                      )
                    })}
                  </div>

                  <p className="ear-stage-caption">
                    {showAnswerKey ? (
                      <>
                        <strong>{question.progression.name}</strong>
                        {question.progression.note ? ` — ${question.progression.note}` : ''}
                        {answerSeconds !== null ? ` Answered in ${formatAnswerSeconds(answerSeconds)}.` : ''}
                        <span className="ear-votes">
                          {canVote ? (
                            <>
                              <button
                                className={`sticking-vote${upvoted === question ? ' is-active' : ''}`}
                                type="button"
                                disabled={upvoted === question}
                                onClick={upvote}
                                aria-label={upvoted === question ? 'Liked' : 'Thumbs up'}
                                title={upvoted === question ? 'Liked' : 'Thumbs up'}
                              >
                                <ThumbIcon />
                              </button>
                              <button
                                className="sticking-vote"
                                type="button"
                                onClick={() => setIsFeedbackOpen(true)}
                                aria-label="Thumbs down"
                                title="Thumbs down"
                              >
                                <ThumbIcon down />
                              </button>
                            </>
                          ) : null}
                        </span>
                      </>
                    ) : (
                      manyBlanks
                        ? `All ${question.chords.length} chords hidden — the key centre is the only thing given. Pick a chip and name it.${loopPlayback ? ' Looping until you check.' : ''}`
                        : `Chord ${question.blanks[0] + 1} of ${question.chords.length} is missing.${loopPlayback ? ' Looping until you answer.' : ''}`
                    )}
                  </p>
                </>
              )}
            </div>

            <div className="surface-card ear-answer-card">
              <div className="ear-answer-row">
                <input
                  id="ear-answer"
                  ref={answerInputRef}
                  className="control-input ear-answer-input"
                  type="text"
                  placeholder={
                    manyBlanks
                      ? `Chord ${selected + 1} of ${question.chords.length} — ${answerHint}`
                      : `Name the missing chord — ${answerHint}`
                  }
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  value={answers[selected] ?? ''}
                  onChange={(event) => {
                    const { value } = event.target
                    setAnswers((previous) => ({ ...previous, [selected]: value }))
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') advanceOrSubmit()
                  }}
                />
                <button
                  className="secondary-button"
                  type="button"
                  onClick={submitAnswer}
                  disabled={!question || showAnswerKey || !hasDraft}
                >
                  Check
                </button>
              </div>
              <p className="ear-hint">
                {showAnswerKey ? (
                  <>Press <code>Enter</code> for the next progression.</>
                ) : (
                  <>
                    <code>ii7</code> <code>V13sus</code> <code>bVII7</code> <code>Dm7</code> <code>V7/ii</code> — root
                    scores 1, function 2, exact extension 3.
                  </>
                )}
              </p>

              <div className="ear-midi-row">
                {midi.status === 'unsupported' ? (
                  <span className="ear-midi-note">
                    Playing the answer in needs Chrome or Edge — Safari has no Web MIDI.
                  </span>
                ) : midi.status === 'ready' ? (
                  <>
                    <span className="ear-midi-badge">MIDI in</span>
                    <span className="ear-midi-note">
                      {midi.devices.length > 0
                        ? midi.devices.join(', ')
                        : 'No keyboard found — plug one in and it will appear.'}
                    </span>
                    {played.held.length > 0 ? (
                      <span className="ear-midi-held">
                        {played.held
                          .map((note) => midiNoteLabel(note, question ? question.key.accidental : 'flat'))
                          .join(' ')}
                      </span>
                    ) : null}
                    {/* A voicing with its root left out, or a note missing, is
                        genuinely more than one chord. Rather than pick for you,
                        the readings it could be are offered to take instead. */}
                    {!showAnswerKey && played.slot === selected
                      && played.heard && played.heard.options.length > 1 ? (
                      <span className="ear-midi-options">
                        <span className="ear-midi-note">or</span>
                        {played.heard.options.slice(1).map((option) => (
                          <button
                            key={option.symbol}
                            className="ear-midi-option"
                            type="button"
                            onClick={() => {
                              setAnswers((previous) => ({ ...previous, [selected]: option.symbol }))
                              if (answerInputRef.current) answerInputRef.current.focus()
                            }}
                          >
                            {option.symbol}
                          </button>
                        ))}
                      </span>
                    ) : null}
                    <span className="ear-midi-note">Sustain pedal moves on.</span>
                  </>
                ) : (
                  <>
                    <button
                      className="ear-midi-connect"
                      type="button"
                      onClick={connectMidiKeyboard}
                      disabled={midi.status === 'connecting'}
                    >
                      {midi.status === 'connecting' ? 'Asking…' : 'Play the answer in'}
                    </button>
                    <span className="ear-midi-note">
                      {midi.status === 'denied'
                        ? `No keyboard: ${midi.error}`
                        : 'Connect a MIDI keyboard and play the chord instead of spelling it.'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <aside className="ear-sidebar">
            {/* Starting a session asks the first question, unless one is
                already waiting for its answer. */}
            <PracticeTimer
              tool="ear-training"
              onStart={() => {
                if (pool.length > 0 && (!question || showAnswerKey)) startQuestion()
              }}
              onComplete={stopPlayback}
              busy={Boolean(question) && !showAnswerKey}
            />

            <div className="surface-card ear-score-card">
              <span className="control-label">Session</span>
              <div className="ear-score-big">
                {sessionPoints}
                {answered > 0 ? (
                  <span className="ear-score-percent">
                    {`(${Math.round((sessionPoints / (answered * POINTS_PER_CHORD)) * 100)}%)`}
                  </span>
                ) : null}
              </div>
              <span className="ear-score-unit">points</span>
              <div className="ear-stat-grid">
                <div className={`ear-stat${streak >= 3 ? ' is-hot' : ''}`}>
                  <strong>{streak}</strong>
                  <span>streak</span>
                </div>
                <div className="ear-stat">
                  <strong>{bestStreak}</strong>
                  <span>best</span>
                </div>
                <div className="ear-stat">
                  <strong>{answered}</strong>
                  <span>answered</span>
                </div>
                <div className="ear-stat">
                  <strong>{bonuses}</strong>
                  <span>extensions</span>
                </div>
              </div>
            </div>

            <div className="surface-card ear-history-card">
              <span className="control-label">Recent</span>
              {history.length === 0 ? (
                <p className="ear-stage-empty">Nothing yet.</p>
              ) : (
                <div className="ear-history-list">
                  {history.map((item) => (
                    <div className="ear-history-row" key={item.id}>
                      <span className="ear-history-chord">{item.chord}</span>
                      <span className="ear-history-name">{item.name}</span>
                      <span className="ear-history-time">{item.seconds != null ? formatAnswerSeconds(item.seconds) : ''}</span>
                      <span className={`ear-history-points is-p${item.points}`}>{item.points}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}

const TWO_FIVE_MODE_OPTIONS = [
  { id: 'both', label: 'Both', modes: ['major', 'minor'] },
  { id: 'major', label: 'Major', modes: ['major'] },
  { id: 'minor', label: 'Minor', modes: ['minor'] },
]
const TWO_FIVE_NEXT_DELAY_MS = 1400
// Kept from when the tool was ii-Vs, so the setting carries over.
const TWO_FIVE_SOUND_KEY = 'lm-ii-v-sound'
const PROGRESSION_TYPES_KEY = 'lm-chord-progression-types'
const ALL_PROGRESSION_TYPES = PROGRESSION_TYPES.map((item) => item.id)

function storedProgressionTypes() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(PROGRESSION_TYPES_KEY))
    const types = Array.isArray(stored) ? ALL_PROGRESSION_TYPES.filter((id) => stored.includes(id)) : []
    return types.length > 0 ? types : ALL_PROGRESSION_TYPES
  } catch {
    return ALL_PROGRESSION_TYPES
  }
}

// Each type on or off one at a time, never none.
function toggledProgressionTypes(types, id) {
  const next = ALL_PROGRESSION_TYPES.filter((item) => (item === id ? !types.includes(item) : types.includes(item)))
  return next.length > 0 ? next : types
}

// A key and a progression come up; play each chord of it on a MIDI keyboard.
// Each chord is checked as it is held (see src/lib/chordProgressions.js), and
// once the last one lands the next question follows on its own.
function ChordProgressionsPage() {
  usePracticeLog('chord-progressions', useRecentActivity())
  const [modeId, setModeId] = useSetting('chord-progressions', 'modeId', 'both', (id) => TWO_FIVE_MODE_OPTIONS.some((item) => item.id === id))
  const modes = TWO_FIVE_MODE_OPTIONS.find((item) => item.id === modeId).modes
  const [types, setTypes] = useSetting('chord-progressions', 'types', storedProgressionTypes,
    (value) => value.length > 0 && value.every((id) => ALL_PROGRESSION_TYPES.includes(id)))
  // Null moves round the keys; a pitch class keeps every question in it.
  const [fixedKey, setFixedKey] = useSetting('chord-progressions', 'key', null,
    (value) => value === null || (Number.isInteger(value) && value >= 0 && value < 12))
  const [question, setQuestion] = useState(() => randomQuestion(types, modes, null, {}, fixedKey))
  // The index of the chord being waited for; past the last one is solved.
  const [step, setStep] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [miss, setMiss] = useState(null)
  const [held, setHeld] = useState([])
  const [stats, setStats] = useState({ solved: 0, streak: 0, best: 0, totalSeconds: 0 })
  const [upvoted, setUpvoted] = useState(null)
  // The question the open feedback form is about, kept apart from the live
  // one, which moves on by itself once solved.
  const [feedbackOn, setFeedbackOn] = useState(null)
  const canVote = useCanVote()
  const [midi, setMidi] = useState({ status: MIDI_SUPPORTED ? 'idle' : 'unsupported', devices: [], error: null })
  const [soundOn, setSoundOn] = useSetting('chord-progressions', 'soundOn', () => {
    try {
      return window.localStorage.getItem(TWO_FIVE_SOUND_KEY) !== 'off'
    } catch {
      return true
    }
  })
  const midiRef = useRef(null)
  const pianoRef = useRef(null)
  const nextTimeoutRef = useRef(null)
  // What this person misses (progressions, keys, single chords) comes up
  // more, what they play quickly less.
  const answerStats = useAnswerStats('chord-progressions')
  const answerTimer = useAnswerTimer()
  // The chords of this question that were missed (a wrong chord let go of)
  // before being played right.
  const missedRef = useRef(new Set())
  const lapsRef = useRef([])
  // The MIDI callbacks are made once, on connect, so they read the question
  // as it stands now off this ref rather than the render they were made in.
  // `fresh` is the notes pressed since the last chord matched. The next chord
  // has to use one of them, so letting go of a Cmaj7 never plays the Am7 that
  // its top three notes also spell.
  const liveRef = useRef({ question, step: 0, revealed: false, matchedThisGesture: false, held: [], fresh: new Set(), soundOn, solve: () => {} })

  useEffect(() => {
    answerTimer.start()
    missedRef.current = new Set()
    lapsRef.current = []
  }, [question, answerTimer])

  useEffect(() => {
    return () => {
      window.clearTimeout(nextTimeoutRef.current)
      midiRef.current?.close()
      pianoRef.current?.close()
    }
  }, [])

  function ask(nextModes = modes, nextTypes = types, nextKey = fixedKey) {
    window.clearTimeout(nextTimeoutRef.current)
    const record = answerStats.items
    const typicalProgression = typicalAnswerTime(record, 'p:')
    const typicalKey = typicalAnswerTime(record, 'k:')
    setQuestion((current) => randomQuestion(nextTypes, nextModes, current, {
      progression: (item) => answerWeight(record[`p:${item.id}`], typicalProgression),
      key: (pc) => answerWeight(record[`k:${pc}`], typicalKey),
    }, nextKey))
    setStep(0)
    setRevealed(false)
    setMiss(null)
    liveRef.current.step = 0
    liveRef.current.matchedThisGesture = false
    liveRef.current.fresh = new Set()
  }

  function chooseTypes(nextTypes) {
    if (nextTypes.join() === types.join()) return
    setTypes(nextTypes)
    ask(modes, nextTypes)
  }



  // The question counts for its progression and key, right when played
  // through without a miss or the answer shown; each chord counts on its own,
  // timed from the chord before it.
  function recordQuestion(solved) {
    const { question: asked, revealed: shown, step: reached } = liveRef.current
    const seconds = solved ? answerTimer.stop() : null
    const clean = solved && !shown && missedRef.current.size === 0
    const id = asked.progression.id
    answerStats.record([
      ...asked.chords.slice(0, solved ? asked.chords.length : reached + 1).map((_, index) => {
        const right = index < reached && !shown && !missedRef.current.has(index)
        return { item: `c:${id}:${index}`, correct: right, seconds: right ? lapsRef.current[index] : null }
      }),
      { item: `p:${id}`, correct: clean, seconds: clean ? seconds : null },
      { item: `k:${asked.key.pc}`, correct: clean, seconds: clean ? seconds : null },
    ])
    return seconds
  }

  function solve() {
    const seconds = recordQuestion(true)
    const clean = !liveRef.current.revealed
    setStats((current) => {
      const streak = clean ? current.streak + 1 : 0
      return {
        solved: current.solved + 1,
        streak,
        best: Math.max(current.best, streak),
        totalSeconds: current.totalSeconds + (seconds ?? 0),
      }
    })
    const ctx = pianoRef.current?.runningContext
    if (ctx) playFillChangeChime(ctx, ctx.currentTime)
    nextTimeoutRef.current = window.setTimeout(() => ask(), TWO_FIVE_NEXT_DELAY_MS)
  }

  // A skip with a keyboard connected is a question given up on; without one
  // nothing was attempted.
  function skip() {
    if (midi.status === 'ready' && question && step < question.chords.length) recordQuestion(false)
    setStats((current) => ({ ...current, streak: 0 }))
    ask()
  }

  // Held is what's down right now, so a chord counts the moment the last of
  // its notes goes down, and moving from the ii to the V with common tones
  // held works. A chord let go of without matching gets a hint.
  function hearChord({ chord, held: heldNow }) {
    const live = liveRef.current
    heldNow.filter((note) => !live.held.includes(note)).forEach((note) => live.fresh.add(note))
    live.held = heldNow
    setHeld(heldNow)
    if (!live.question || live.step >= live.question.chords.length) {
      if (heldNow.length === 0) live.matchedThisGesture = false
      return
    }

    const target = live.question.chords[live.step]
    const usesFresh = heldNow.some((note) => live.fresh.has(note))
    if (usesFresh && matchesChord(heldNow, target)) {
      live.matchedThisGesture = true
      live.fresh = new Set()
      lapsRef.current[live.step] = answerTimer.lap()
      live.step += 1
      setStep(live.step)
      setMiss(null)
      if (live.step === live.question.chords.length) live.solve()
      return
    }

    if (heldNow.length === 0) {
      if (!live.matchedThisGesture && chord.length >= MIN_NOTES) {
        const heard = recogniseChord(chord, live.question.key)
        missedRef.current.add(live.step)
        setMiss({ role: target.role, heard: heard?.symbol ?? null })
      }
      live.matchedThisGesture = false
    }
  }

  async function connectMidiKeyboard() {
    if (!MIDI_SUPPORTED || midi.status === 'connecting' || midi.status === 'ready') return
    setMidi((previous) => ({ ...previous, status: 'connecting', error: null }))
    try {
      // The connect button is the user gesture the audio clock needs.
      pianoRef.current ??= createLivePiano({ isSoundOn: () => liveRef.current.soundOn })
      const piano = pianoRef.current
      await piano.start()
      const connection = await connectMidi({
        onNote: piano.note,
        onChord: hearChord,
        onSustain: piano.sustain,
        onDevices: (devices) => setMidi((previous) => ({ ...previous, devices })),
        onError: (error) => setMidi((previous) => ({ ...previous, error: String(error?.message ?? error) })),
      })
      midiRef.current = connection
      answerTimer.start()
      lapsRef.current = []
      setMidi({ status: 'ready', devices: connection.devices, error: null })
    } catch (error) {
      setMidi({ status: 'denied', devices: [], error: String(error?.message ?? error) })
    }
  }

  function toggleSound(next) {
    setSoundOn(next)
  }

  function describeQuestion(asked, reached, shown) {
    return {
      key: [asked.progression.id, asked.key.pc, asked.chords.map((chord) => chord.symbol).join(',')].join('|'),
      reached,
      revealed: shown,
    }
  }

  function upvote() {
    sendFeedback('chord-progressions', { vote: 'up', ...describeQuestion(question, step, revealed) })
    setUpvoted(question)
  }

  function submitDownvote({ tags, note }) {
    const { asked, reached, shown } = feedbackOn
    sendFeedback('chord-progressions', { vote: 'down', ...describeQuestion(asked, reached, shown), tags, note })
    setFeedbackOn(null)
  }

  // Declared after solve so the ref always holds this render's copy.
  useEffect(() => {
    liveRef.current = { ...liveRef.current, question, step, revealed, soundOn, solve }
  })

  const accidental = question?.key.accidental ?? 'flat'
  const isSolved = question !== null && step === question.chords.length
  const averageSeconds = stats.solved > 0 ? stats.totalSeconds / stats.solved : null

  return (
    <div style={pageShellStyle}>
      <SiteNav />
      {feedbackOn ? (
        <GeneratorFeedbackDialog
          open
          summary={`${feedbackOn.asked.progression.name} in ${feedbackOn.asked.key.label}: ${feedbackOn.asked.chords.map((chord) => `${chord.role} (${chord.symbol})`).join(' – ')}`}
          tags={CHORD_PROGRESSION_FEEDBACK_TAGS}
          submitLabel="Log Feedback"
          onSubmit={submitDownvote}
          onCancel={() => setFeedbackOn(null)}
        />
      ) : null}

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' , marginBottom: '28px' }}>Chord Progressions</h1>

        <div className="twofive-layout">
          <div className="twofive-main">
            <div className="surface-card twofive-controls" style={cardStyle}>
              <div className="twofive-control">
                <span className="control-label">Keys</span>
                <div className="sticking-chips">
                  {TWO_FIVE_MODE_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`ear-level-chip${item.id === modeId ? ' is-active' : ''}`}
                      aria-pressed={item.id === modeId}
                      onClick={() => {
                        setModeId(item.id)
                        ask(item.modes)
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="twofive-control">
                <label className="control-label" htmlFor="twofive-key">Key</label>
                <select
                  id="twofive-key"
                  className="control-input ear-select"
                  value={fixedKey === null ? 'any' : String(fixedKey)}
                  onChange={(event) => {
                    const next = event.target.value === 'any' ? null : Number(event.target.value)
                    setFixedKey(next)
                    ask(modes, types, next)
                  }}
                >
                  <option value="any">Every key</option>
                  {KEYS.map((item) => (
                    <option key={item.pc} value={item.pc}>
                      {modeId === 'minor' ? keyForMode(item, 'minor').label : modeId === 'major' ? keyForMode(item, 'major').label : `${item.name} / ${keyForMode(item, 'minor').label}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="twofive-control twofive-types">
                <span className="control-label">Progressions</span>
                <div className="sticking-chips">
                  <button
                    type="button"
                    className={`ear-level-chip${types.length === ALL_PROGRESSION_TYPES.length ? ' is-active' : ''}`}
                    aria-pressed={types.length === ALL_PROGRESSION_TYPES.length}
                    onClick={() => chooseTypes(ALL_PROGRESSION_TYPES)}
                  >
                    All
                  </button>
                  {PROGRESSION_TYPES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`ear-level-chip${types.includes(item.id) ? ' is-active' : ''}`}
                      aria-pressed={types.includes(item.id)}
                      onClick={() => chooseTypes(toggledProgressionTypes(types, item.id))}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="twofive-control">
                <span className="control-label">Sound</span>
                <div className="sticking-chips">
                  {[true, false].map((item) => (
                    <button
                      key={String(item)}
                      type="button"
                      className={`ear-level-chip${item === soundOn ? ' is-active' : ''}`}
                      aria-pressed={item === soundOn}
                      onClick={() => toggleSound(item)}
                    >
                      {item ? 'On' : 'Off'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={`surface-card twofive-question${isSolved ? ' is-solved' : ''}`} style={cardStyle}>
              {question ? (
                <>
                  <span className="control-label">Your key</span>
                  <div key={`${question.key.pc}-${question.progression.id}`} className="twofive-key">{question.key.label}</div>
                  <div className="twofive-progression">{question.progression.name}</div>

                  <div className="twofive-chords">
                    {question.chords.map((chord, index) => {
                      const isDone = step > index
                      const isCurrent = step === index && midi.status === 'ready'
                      return (
                        <div
                          key={index}
                          className={`twofive-chord${isDone ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`}
                        >
                          <span className="twofive-role">{chord.role}</span>
                          <span className="twofive-symbol">{isDone || revealed ? chord.symbol : '?'}</span>
                        </div>
                      )
                    })}
                  </div>

                  <div className="twofive-status" aria-live="polite">
                    {isSolved
                      ? 'Got it. Next one coming up.'
                      : miss
                        ? `Not the ${miss.role}${miss.heard ? `: that sounded like ${miss.heard}` : ''}.`
                        : midi.status === 'ready'
                          ? `Play the ${question.chords[step].role}.`
                          : ''}
                  </div>
                </>
              ) : (
                <div className="twofive-status">
                  None of the progressions picked come in {modeId === 'minor' ? 'minor' : 'major'} keys. Turn on another type or change the keys.
                </div>
              )}

              <div className="ear-midi-row twofive-midi">
                {midi.status === 'unsupported' ? (
                  <span className="ear-midi-note">This browser can't read MIDI. Try Chrome or Edge.</span>
                ) : midi.status === 'ready' ? (
                  <>
                    <span className="ear-midi-badge">{midi.devices.length > 0 ? midi.devices.join(', ') : 'Waiting for a keyboard'}</span>
                    {held.length > 0 ? (
                      <span className="ear-midi-held">{held.map((note) => midiNoteLabel(note, accidental)).join(' ')}</span>
                    ) : null}
                  </>
                ) : (
                  <>
                    <button
                      className="ear-midi-connect"
                      type="button"
                      onClick={connectMidiKeyboard}
                      disabled={midi.status === 'connecting'}
                    >
                      {midi.status === 'connecting' ? 'Asking…' : 'Connect MIDI keyboard'}
                    </button>
                    {midi.status === 'denied' ? <span className="ear-midi-note">No keyboard: {midi.error}</span> : null}
                  </>
                )}
              </div>

              <div className="twofive-actions">
                {canVote && question ? (
                  <>
                    <button
                      className={`sticking-vote${upvoted === question ? ' is-active' : ''}`}
                      type="button"
                      disabled={upvoted === question}
                      onClick={upvote}
                      aria-label={upvoted === question ? 'Liked' : 'Thumbs up'}
                      title={upvoted === question ? 'Liked' : 'Thumbs up'}
                    >
                      <ThumbIcon />
                    </button>
                    <button
                      className="sticking-vote"
                      type="button"
                      onClick={() => setFeedbackOn({ asked: question, reached: step, shown: revealed })}
                      aria-label="Thumbs down"
                      title="Thumbs down"
                    >
                      <ThumbIcon down />
                    </button>
                  </>
                ) : null}
                <button className="secondary-button" type="button" disabled={!question || revealed || isSolved} onClick={() => setRevealed(true)}>
                  Show Answer
                </button>
                <button className="primary-button" type="button" disabled={!question} onClick={skip}>
                  Skip
                </button>
              </div>
            </div>
          </div>

          <aside className="ear-sidebar">
            <PracticeTimer tool="chord-progressions" busy={midi.status === 'ready' && question !== null && !isSolved} />

            <div className="surface-card ear-score-card" style={cardStyle}>
              <span className="control-label">Session</span>
              <div className="ear-score-big">{stats.solved}</div>
              <span className="ear-score-unit">solved</span>
              <div className="ear-stat-grid">
                <div className={`ear-stat${stats.streak >= 3 ? ' is-hot' : ''}`}>
                  <strong>{stats.streak}</strong>
                  <span>streak</span>
                </div>
                <div className="ear-stat">
                  <strong>{stats.best}</strong>
                  <span>best</span>
                </div>
                <div className="ear-stat">
                  <strong>{averageSeconds === null ? '–' : `${averageSeconds.toFixed(1)}s`}</strong>
                  <span>average</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <p className="twofive-credit">
          Piano: Salamander Grand Piano by Alexander Holm, used under{' '}
          <a className="text-link" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>.
        </p>
      </section>
    </div>
  )
}

const FLOATING_METRONOME_KEY = 'lm-floating-metronome'
const FLOATING_METRONOME_SUBDIVISIONS = [
  { id: 'quarter', label: '♩', title: 'Quarter notes', perBeat: 1 },
  { id: 'eighth', label: '♫', title: 'Eighth notes', perBeat: 2 },
  { id: 'triplet', label: '3', title: 'Eighth-note triplets', perBeat: 3 },
  { id: 'sixteenth', label: '16', title: 'Sixteenth notes', perBeat: 4 },
]
const FLOATING_METRONOME_DEFAULTS = { tempo: 80, beats: 4, subdivision: 'quarter', accent: true, volume: 80 }

// Counts down against the wall clock so a throttled background tab still ends
// on time. Returns the interval id.
function startWallClockCountdown(seconds, onTick, onDone) {
  const endsAt = Date.now() + seconds * 1000
  const intervalId = window.setInterval(() => {
    const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
    onTick(left)
    if (left === 0) {
      window.clearInterval(intervalId)
      onDone()
    }
  }, 250)
  return intervalId
}

// After "Until I stop" on a session's end: counts the extra time up from 0,
// against the wall clock. Returns the interval id.
function startWallClockCountUp(onTick) {
  const startedAt = Date.now()
  onTick(0)
  return window.setInterval(() => onTick(Math.floor((Date.now() - startedAt) / 1000)), 250)
}

function formatOvertime(seconds) {
  return `+${formatSessionTime(seconds)}`
}

function readFloatingMetronomeSettings() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(FLOATING_METRONOME_KEY) || '{}')
    return { ...FLOATING_METRONOME_DEFAULTS, ...stored }
  } catch {
    return FLOATING_METRONOME_DEFAULTS
  }
}

// A compact metronome that floats on student pages: tempo and play/pause, with
// beats, subdivision, accent, volume, tap tempo and a session timer one tap
// away. Settings are remembered per browser.
function FloatingMetronome() {
  return (
    <RememberedSettings tool="floating-metronome">
      <FloatingMetronomeControls />
    </RememberedSettings>
  )
}

function FloatingMetronomeControls() {
  const [settings, setSettings] = useSetting('floating-metronome', 'settings', readFloatingMetronomeSettings)
  const [tempoDraft, setTempoDraft] = useState(() => String(settings.tempo))
  const [expanded, setExpanded] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [activeBeat, setActiveBeat] = useState(null)
  const [sessionMinutes, setSessionMinutes] = useSetting('floating-metronome', 'sessionMinutes', String(DEFAULT_SESSION_MINUTES))
  const [remainingSeconds, setRemainingSeconds] = useState(null)
  const [isCompleteOpen, setIsCompleteOpen] = useState(false)
  const [category, setCategory] = useState('metronome')
  // After "Until I stop", as on the metronome page.
  const [overtimeSeconds, setOvertimeSeconds] = useState(null)
  const isOpenEnded = overtimeSeconds !== null
  const holdsPractice = isPlaying ? remainingSeconds !== null || isOpenEnded : isCompleteOpen
  usePracticeLog('metronome', isPlaying, { hold: holdsPractice, background: true })
  useScreenWakeLock(isPlaying)
  const audioContextRef = useRef(null)
  const schedulerRef = useRef(null)
  const sessionIntervalRef = useRef(null)
  const nextTickTimeRef = useRef(0)
  const tickRef = useRef(0)
  const visualTimeoutsRef = useRef([])
  const tapTimesRef = useRef([])
  const settingsRef = useRef(settings)

  useEffect(() => {
    settingsRef.current = settings
    try {
      window.localStorage.setItem(FLOATING_METRONOME_KEY, JSON.stringify(settings))
    } catch {
      // Remembering settings is only a convenience.
    }
  }, [settings])

  useEffect(() => {
    return () => {
      window.clearInterval(schedulerRef.current)
      window.clearInterval(sessionIntervalRef.current)
      visualTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId))
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
    }
  }, [])

  function update(changes) {
    setSettings((current) => ({ ...current, ...changes }))
  }

  function setTempo(value) {
    const nextTempo = Math.round(clamp(value, 30, 300))
    update({ tempo: nextTempo })
    setTempoDraft(String(nextTempo))
  }

  // Same rule as the metronome page: keep partial entries like "9" while typing.
  function updateTempoDraft(event) {
    const { value } = event.target
    setTempoDraft(value)
    const parsed = Number(value)
    if (value.trim() !== '' && Number.isFinite(parsed) && parsed >= 30 && parsed <= 300) {
      update({ tempo: parsed })
    }
  }

  function commitTempo() {
    const parsed = Number(tempoDraft)
    setTempo(tempoDraft.trim() === '' || !Number.isFinite(parsed) ? settings.tempo : parsed)
  }

  function tapTempo() {
    const now = window.performance.now()
    const taps = tapTimesRef.current.filter((time) => now - time < 2500)
    taps.push(now)
    tapTimesRef.current = taps.slice(-6)
    if (tapTimesRef.current.length >= 2) {
      const intervals = tapTimesRef.current.slice(1).map((time, index) => time - tapTimesRef.current[index])
      const average = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length
      setTempo(60000 / average)
    }
  }

  function scheduleTick(ctx, tick, time) {
    const { beats, subdivision, accent, volume } = settingsRef.current
    const perBeat = FLOATING_METRONOME_SUBDIVISIONS.find((option) => option.id === subdivision)?.perBeat ?? 1
    const tickInBar = tick % (beats * perBeat)
    const level = volume / 100

    if (tickInBar % perBeat === 0) {
      const beat = tickInBar / perBeat
      if (beat === 0 && accent) playMetronomeClick(ctx, time, 1320, 0.36 * level, 0.055)
      else playMetronomeClick(ctx, time, 920, 0.26 * level)

      const delay = Math.max(0, (time - ctx.currentTime) * 1000)
      visualTimeoutsRef.current.push(
        window.setTimeout(() => setActiveBeat(beat), delay),
        window.setTimeout(() => setActiveBeat(null), delay + 100),
      )
      if (visualTimeoutsRef.current.length > 64) visualTimeoutsRef.current.splice(0, 32)
    } else {
      playMetronomeClick(ctx, time, 720, 0.16 * level)
    }
  }

  async function start() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!audioContextRef.current) audioContextRef.current = new AudioContextClass()
    const ctx = audioContextRef.current
    if (ctx.state === 'suspended') await ctx.resume()

    tickRef.current = 0
    nextTickTimeRef.current = ctx.currentTime + 0.08
    schedulerRef.current = window.setInterval(() => {
      while (nextTickTimeRef.current < ctx.currentTime + METRONOME_SCHEDULE_AHEAD_SECONDS) {
        scheduleTick(ctx, tickRef.current, nextTickTimeRef.current)
        const { tempo, subdivision } = settingsRef.current
        const perBeat = FLOATING_METRONOME_SUBDIVISIONS.find((option) => option.id === subdivision)?.perBeat ?? 1
        nextTickTimeRef.current += 60 / tempo / perBeat
        tickRef.current += 1
      }
    }, METRONOME_LOOKAHEAD_MS)
    setIsPlaying(true)
  }

  // The session timer runs off the transport, against the wall clock.
  function startSessionTimer(chosenMinutes = sessionMinutes) {
    const minutes = clampWholeNumber(chosenMinutes, 0, 240)
    if (minutes === 0) return
    setRemainingSeconds(minutes * 60)
    sessionIntervalRef.current = startWallClockCountdown(minutes * 60, setRemainingSeconds, () => stop({ playCompletion: true }))
  }

  function stop({ playCompletion = false, finish = false } = {}) {
    window.clearInterval(schedulerRef.current)
    window.clearInterval(sessionIntervalRef.current)
    schedulerRef.current = null
    sessionIntervalRef.current = null
    visualTimeoutsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId))
    visualTimeoutsRef.current = []
    setActiveBeat(null)
    setRemainingSeconds(null)
    setOvertimeSeconds(null)
    setIsPlaying(false)
    if (playCompletion && audioContextRef.current) {
      playSessionCompleteSound(audioContextRef.current)
      setIsCompleteOpen(true)
    }
    if (finish) setIsCompleteOpen(true)
  }

  function togglePlayback() {
    if (isPlaying) {
      stop({ finish: isOpenEnded })
    } else {
      startSessionTimer()
      start()
    }
  }

  return (
    <div className={`floating-metronome${expanded ? ' is-expanded' : ''}`} role="region" aria-label="Metronome">
      {expanded ? (
        <div className="floating-metronome-panel" id="floating-metronome-settings">
          <div className="floating-metronome-beats" aria-hidden="true">
            {Array.from({ length: settings.beats }, (_, index) => (
              <span key={index} className={activeBeat === index ? 'is-active' : undefined} />
            ))}
          </div>

          <div className="floating-metronome-row">
            <button className="floating-metronome-step" type="button" onClick={() => setTempo(settings.tempo - 1)} aria-label="Slower">−</button>
            <input
              className="floating-metronome-slider"
              type="range"
              min="30"
              max="300"
              value={settings.tempo}
              onChange={(event) => setTempo(Number(event.target.value))}
              aria-label="Tempo"
            />
            <button className="floating-metronome-step" type="button" onClick={() => setTempo(settings.tempo + 1)} aria-label="Faster">+</button>
          </div>

          <button className="secondary-button floating-metronome-tap" type="button" onClick={tapTempo}>Tap Tempo</button>

          <div className="floating-metronome-field">
            <span className="control-label">Beats per bar</span>
            <div className="floating-metronome-row">
              <button className="floating-metronome-step" type="button" onClick={() => update({ beats: Math.max(1, settings.beats - 1) })} aria-label="Fewer beats">−</button>
              <span className="floating-metronome-value">{settings.beats}</span>
              <button className="floating-metronome-step" type="button" onClick={() => update({ beats: Math.min(12, settings.beats + 1) })} aria-label="More beats">+</button>
            </div>
          </div>

          <div className="floating-metronome-field">
            <span className="control-label">Subdivision</span>
            <div className="floating-metronome-segments" role="group" aria-label="Subdivision">
              {FLOATING_METRONOME_SUBDIVISIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  title={option.title}
                  aria-label={option.title}
                  aria-pressed={settings.subdivision === option.id}
                  onClick={() => update({ subdivision: option.id })}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <label className="floating-metronome-check">
            <input type="checkbox" checked={settings.accent} onChange={(event) => update({ accent: event.target.checked })} />
            Accent beat 1
          </label>

          <label className="floating-metronome-field">
            <span className="control-label">Volume</span>
            <input
              className="floating-metronome-slider"
              type="range"
              min="5"
              max="100"
              value={settings.volume}
              onChange={(event) => update({ volume: Number(event.target.value) })}
            />
          </label>

          <label className="floating-metronome-field">
            <span className="control-label">Session timer (minutes, 0 = off)</span>
            <input
              className="control-input floating-metronome-minutes"
              type="number"
              inputMode="numeric"
              min="0"
              max="240"
              value={sessionMinutes}
              disabled={isPlaying}
              onChange={(event) => setSessionMinutes(event.target.value)}
            />
          </label>
        </div>
      ) : null}

      <div className="floating-metronome-bar">
        <button
          className={`floating-metronome-play${activeBeat != null ? ' is-pulsing' : ''}`}
          type="button"
          onClick={togglePlayback}
          aria-label={isOpenEnded ? 'Finish session' : isPlaying ? 'Pause metronome' : 'Play metronome'}
        >
          {isOpenEnded ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" /></svg>
          ) : isPlaying ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" /></svg>
          )}
        </button>
        <input
          className="floating-metronome-tempo"
          type="number"
          inputMode="numeric"
          min="30"
          max="300"
          value={tempoDraft}
          onChange={updateTempoDraft}
          onBlur={commitTempo}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          aria-label="Tempo in BPM"
        />
        <span className="floating-metronome-unit">{isOpenEnded
            ? formatOvertime(overtimeSeconds)
            : remainingSeconds != null ? formatSessionTime(remainingSeconds) : 'BPM'}</span>
        <button
          className="floating-metronome-toggle"
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          aria-controls="floating-metronome-settings"
          aria-label={expanded ? 'Hide metronome settings' : 'Show metronome settings'}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
        </button>
      </div>
      <SessionCompleteDialog
        open={isCompleteOpen}
        onClose={() => {
          setIsCompleteOpen(false)
          releaseHeldPractice('metronome', category)
        }}
        onAddMinutes={(minutes) => {
          setIsCompleteOpen(false)
          startSessionTimer(minutes)
          start()
        }}
        onKeepGoing={() => {
          setIsCompleteOpen(false)
          sessionIntervalRef.current = startWallClockCountUp(setOvertimeSeconds)
          start()
        }}
        categories={METRONOME_CATEGORIES}
        category={category}
        onCategoryChange={setCategory}
      />
    </div>
  )
}

function formatPracticeTime(seconds) {
  const minutes = Math.round(seconds / 60)
  if (seconds > 0 && minutes === 0) return '<1m'
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${String(minutes % 60).padStart(2, '0')}m` : `${minutes}m`
}

// On every practice tool: enter a PIN once and this browser logs time spent
// with each tool against it (src/lib/practiceLog.js).
function PracticePin() {
  const person = usePracticePin()
  const { pathname } = useLocation()
  const isStatsPage = pathname === '/practice-stats'
  const isJournalPage = pathname === '/journal'
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState(null)

  async function save(event) {
    event.preventDefault()
    if (!/^\d{4}$/.test(draft)) {
      setStatus('A PIN is four digits.')
      return
    }
    setStatus('Checking…')
    try {
      const found = await lookUpPracticePin(draft)
      if (!found) {
        setStatus("That PIN isn't set up.")
        return
      }
      rememberPracticePin({ pin: draft, name: found.name })
      setIsEditing(false)
      setDraft('')
      setStatus(null)
    } catch {
      setStatus("Couldn't check the PIN right now.")
    }
  }

  if (person && !isEditing) {
    return (
      <div className="practice-pin">
        <span>Logging practice for {person.name.split(' ')[0]}</span>
        {isStatsPage ? null : <Link className="dropdown-link" to="/practice-stats">My Stats</Link>}
        {isJournalPage ? null : <Link className="dropdown-link" to="/journal">My Journal</Link>}
        <button className="dropdown-link" type="button" onClick={() => setIsEditing(true)}>Change PIN</button>
      </div>
    )
  }
  return (
    <form className="practice-pin" onSubmit={save}>
      {person ? null : <span>Enter your PIN to log your practice.</span>}
      <input
        className="control-input practice-pin-input"
        inputMode="numeric"
        autoComplete="off"
        maxLength="4"
        placeholder="PIN"
        aria-label="Practice PIN"
        value={draft}
        autoFocus
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
      />
      <button className="secondary-button" type="submit">Save</button>
      {person ? (
        <button
          className="practice-pin-link"
          type="button"
          onClick={() => {
            setIsEditing(false)
            setStatus(null)
          }}
        >
          Cancel
        </button>
      ) : null}
      {person ? (
        <button
          className="practice-pin-link"
          type="button"
          onClick={() => {
            rememberPracticePin(null)
            setIsEditing(false)
          }}
        >
          Stop logging
        </button>
      ) : null}
      {status ? <span className="practice-pin-status">{status}</span> : null}
    </form>
  )
}

// How much a day's practice shades its calendar square: four steps of the
// accent, near the surface for a little practice and full for an hour or
// more.
const PRACTICE_LEVELS = [
  { from: 1, label: 'Under 15m' },
  { from: 15 * 60, label: '15–30m' },
  { from: 30 * 60, label: '30–60m' },
  { from: 60 * 60, label: '1h+' },
]
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

function practiceLevel(seconds) {
  return PRACTICE_LEVELS.findLastIndex((level) => seconds >= level.from) + 1
}

// A month of practice, Monday first, each day shaded by how long it was.
// Hovering or focusing a day shows its time with each tool. With `onPickDay`,
// days with practice can be clicked.
function PracticeCalendar({ days, onPickDay }) {
  const today = new Date()
  const todayKey = localDay(today)
  const [month, setMonth] = useState({ year: today.getFullYear(), index: today.getMonth() })
  const [hovered, setHovered] = useState(null)
  const first = new Date(month.year, month.index, 1)
  const daysInMonth = new Date(month.year, month.index + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const isCurrentMonth = month.year === today.getFullYear() && month.index === today.getMonth()
  const step = (delta) => {
    const date = new Date(month.year, month.index + delta, 1)
    setMonth({ year: date.getFullYear(), index: date.getMonth() })
    setHovered(null)
  }
  const cells = Array.from({ length: daysInMonth }, (_, index) => {
    const key = localDay(new Date(month.year, month.index, index + 1))
    const byTool = days[key] ?? {}
    const seconds = Object.values(byTool).reduce((total, value) => total + value, 0)
    return { key, date: index + 1, byTool, seconds, isFuture: key > todayKey }
  })
  const shown = cells.find((cell) => cell.key === hovered)

  return (
    <div className="practice-calendar">
      <div className="practice-calendar-header">
        <button className="practice-calendar-step" type="button" onClick={() => step(-1)} aria-label="Previous month">‹</button>
        <span>{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
        <button className="practice-calendar-step" type="button" onClick={() => step(1)} disabled={isCurrentMonth} aria-label="Next month">›</button>
      </div>
      <div className="practice-calendar-grid" onMouseLeave={() => setHovered(null)}>
        {WEEKDAYS.map((day, index) => <span key={index} className="practice-calendar-weekday">{day}</span>)}
        {Array.from({ length: lead }, (_, index) => <span key={`lead-${index}`} />)}
        {cells.map((cell) => (
          <span
            key={cell.key}
            className={`practice-calendar-day is-level-${practiceLevel(cell.seconds)}${cell.key === todayKey ? ' is-today' : ''}${cell.isFuture ? ' is-future' : ''}${onPickDay && cell.seconds ? ' is-pickable' : ''}`}
            tabIndex={cell.isFuture ? undefined : 0}
            {...(onPickDay && cell.seconds ? {
              role: 'button',
              title: 'See or delete sessions',
              onClick: () => onPickDay(cell.key),
              onKeyDown: (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                onPickDay(cell.key)
              },
            } : null)}
            aria-label={`${cell.key}: ${cell.seconds ? formatPracticeTime(cell.seconds) : 'no practice'}`}
            onMouseEnter={() => setHovered(cell.key)}
            onFocus={() => setHovered(cell.key)}
            onBlur={() => setHovered(null)}
          >
            {cell.date}
          </span>
        ))}
      </div>
      <div className="practice-calendar-footer">
        {shown ? (
          <span className="practice-calendar-detail">
            <strong>
              {new Date(`${shown.key}T12:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
              {' · '}
              {shown.seconds ? formatPracticeTime(shown.seconds) : 'No practice'}
            </strong>
            {Object.entries(shown.byTool)
              .sort((a, b) => b[1] - a[1])
              .map(([tool, seconds]) => (
                <span key={tool}>{PRACTICE_TOOL_LABELS[tool] ?? tool} {formatPracticeTime(seconds)}</span>
              ))}
          </span>
        ) : (
          <span className="practice-calendar-legend" aria-label="Shading: less to more practice">
            {PRACTICE_LEVELS.map((level, index) => (
              <span key={level.label}>
                <i className={`is-level-${index + 1}`} />
                {level.label}
              </span>
            ))}
          </span>
        )}
      </div>
    </div>
  )
}

// One day's sessions in Luke's log, each with a Delete that asks once more
// before it's gone. Mounted per day, so it always opens on that day's list.
function PracticeDayDialog({ pin, day, onDaysChange, onClose }) {
  const dialogRef = useRef(null)
  const [state, setState] = useState({ status: 'loading', sessions: [] })
  const [confirming, setConfirming] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal()
    let cancelled = false
    fetchDaySessions(pin, day)
      .then((sessions) => {
        if (!cancelled) setState({ status: 'ready', sessions })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error', sessions: [] })
      })
    return () => {
      cancelled = true
    }
  }, [pin, day])

  async function remove(id) {
    setDeleting(id)
    setFailed(false)
    try {
      const days = await deletePracticeSession(pin, id)
      setState((current) => ({ ...current, sessions: current.sessions.filter((session) => session.id !== id) }))
      onDaysChange(days)
    } catch {
      setFailed(true)
    }
    setDeleting(null)
    setConfirming(null)
  }

  return (
    <dialog
      ref={dialogRef}
      className="sticking-feedback practice-day"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <h2 className="session-complete-title">
        {new Date(`${day}T12:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </h2>
      {state.status === 'loading' ? <p className="student-notes-status">Loading…</p> : null}
      {state.status === 'error' ? <p className="student-notes-status">{"The sessions couldn't be loaded right now."}</p> : null}
      {state.status === 'ready' && state.sessions.length === 0 ? <p className="student-notes-status">No sessions on this day.</p> : null}
      {state.sessions.length > 0 ? (
        <ul className="practice-day-sessions">
          {state.sessions.map((session) => (
            <li key={session.id}>
              <span>
                <strong>{PRACTICE_TOOL_LABELS[session.tool] ?? session.tool}</strong>
                <small>
                  {session.startedAt ? `${session.startedAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })} · ` : ''}
                  {formatPracticeTime(session.seconds)}
                </small>
              </span>
              {confirming === session.id ? (
                <span className="practice-day-confirm">
                  <button className="secondary-button is-danger" type="button" disabled={deleting !== null} onClick={() => remove(session.id)}>
                    {deleting === session.id ? 'Deleting…' : 'Delete for good'}
                  </button>
                  <button className="secondary-button" type="button" disabled={deleting !== null} onClick={() => setConfirming(null)}>Keep</button>
                </span>
              ) : (
                <button
                  className="secondary-button"
                  type="button"
                  disabled={deleting !== null}
                  onClick={() => {
                    setFailed(false)
                    setConfirming(session.id)
                  }}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {failed ? <p className="student-notes-status" role="alert">{"That session couldn't be deleted. Try again."}</p> : null}
      <div className="sticking-feedback-actions">
        <button className="primary-button" type="button" onClick={onClose}>Done</button>
      </div>
    </dialog>
  )
}

// Time with the tools: this week, the daily average, the streak and all
// time; a calendar of the days; and each tool's share.
// Practice time, or once the quiz tools have answers to show, those in its
// place (in place rather than below, so /practice-stats still fits one
// screen). The switch between them sits above the stats unless the page puts
// it somewhere of its own, passing `view` and `onViewChange`.
function PracticeStatsSwitch({ view, onViewChange, className = '' }) {
  return (
    <div className={`sticking-chips practice-stats-switch ${className}`}>
      {[['time', 'Practice time'], ['answers', 'Answers']].map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={`ear-level-chip${view === id ? ' is-active' : ''}`}
          aria-pressed={view === id}
          onClick={() => onViewChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function PracticeStats({ days, answers, view: placedView, onViewChange, onPickDay }) {
  const [ownView, setOwnView] = useState('time')
  const view = placedView ?? ownView
  const summary = summarizePractice(days)
  const tools = Object.entries(summary.tools).sort((a, b) => b[1].allTime - a[1].allTime)
  const insights = answerInsightRows(answers)
  if (summary.allTime === 0) return <p className="student-notes-status">No practice logged yet.</p>
  return (
    <div className="practice-stats">
      <div className="practice-stats-tiles">
        <div>
          <span className="stat-label">This week</span>
          <strong>{formatPracticeTime(summary.week)}</strong>
        </div>
        <div>
          <span className="stat-label">Daily average</span>
          <strong>{formatPracticeTime(summary.dailyAverage)}</strong>
          <small>last {summary.averageDays} {summary.averageDays === 1 ? 'day' : 'days'}</small>
        </div>
        <div>
          <span className="stat-label">Streak</span>
          <strong>{summary.streak} {summary.streak === 1 ? 'day' : 'days'}</strong>
        </div>
        <div>
          <span className="stat-label">All time</span>
          <strong>{formatPracticeTime(summary.allTime)}</strong>
        </div>
      </div>
      {insights.length > 0 && !onViewChange ? <PracticeStatsSwitch view={view} onViewChange={setOwnView} /> : null}
      {view === 'answers' && insights.length > 0 ? <AnswerInsights rows={insights} /> : (
        <div className="practice-stats-body">
          <PracticeCalendar days={days} onPickDay={onPickDay} />
          <table className="practice-stats-tools">
            <thead>
              <tr>
                <th>Tool</th>
                <th>Daily avg</th>
                <th>This week</th>
                <th>All time</th>
              </tr>
            </thead>
            <tbody>
              {tools.map(([tool, totals]) => (
                <tr key={tool}>
                  <td>{PRACTICE_TOOL_LABELS[tool] ?? tool}</td>
                  <td>{totals.dailyAverage ? formatPracticeTime(totals.dailyAverage) : '–'}</td>
                  <td>{totals.week ? formatPracticeTime(totals.week) : '–'}</td>
                  <td>{formatPracticeTime(totals.allTime)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// What the quiz tools' answers say: how often they're right, how quick, and
// the questions missed most lately (the ones those tools now bring up more).
const ANSWER_INSIGHT_TOOLS = [
  {
    tool: 'ear-training',
    label(item) {
      const [kind, id, index] = item.split(':')
      const progression = progressions.find((entry) => entry.id === id)
      if (!progression) return null
      return kind === 'c' ? `${progression.name}: ${romanLabel(progression.chords[Number(index)] ?? {})}` : progression.name
    },
  },
  {
    tool: 'chord-progressions',
    label(item) {
      const [kind, id, index] = item.split(':')
      if (kind === 'k') return `Key of ${KEYS[Number(id)]?.name ?? '?'}`
      const progression = KEYBOARD_PROGRESSIONS.find((entry) => entry.id === id)
      if (!progression) return null
      return kind === 'c' ? `${progression.name}: ${progression.chords[Number(index)]?.label ?? '?'}` : progression.name
    },
  },
]

function answerInsightRows(tools) {
  return ANSWER_INSIGHT_TOOLS.map(({ tool, label }) => {
    const items = Object.entries(tools?.[tool] ?? {})
    const questions = items.filter(([item]) => item.startsWith('p:'))
    const asked = questions.reduce((sum, [, record]) => sum + record.n, 0)
    if (asked === 0) return null
    const right = questions.reduce((sum, [, record]) => sum + record.right, 0)
    const typical = typicalAnswerTime(tools[tool], 'p:')
    const weak = items
      .filter(([, record]) => record.n >= 2 && record.accuracy < 0.75)
      .sort((a, b) => a[1].accuracy - b[1].accuracy || b[1].n - a[1].n)
      .map(([item, record]) => ({ name: label(item), record }))
      .filter((entry) => entry.name)
      .slice(0, 4)
    return { tool, asked, right, typical, weak }
  }).filter(Boolean)
}

function AnswerInsights({ rows }) {
  return (
    <div className="answer-insights">
      {rows.map((row) => (
        <div key={row.tool} className="answer-insights-tool">
          <h3>{PRACTICE_TOOL_LABELS[row.tool]}</h3>
          <p>
            {`${Math.round((row.right / row.asked) * 100)}% right of ${row.asked}`}
            {row.typical !== null ? ` · usually ${formatAnswerSeconds(row.typical)}` : ''}
          </p>
          {row.weak.length > 0 ? <span className="stat-label">Missed most lately</span> : null}
          {row.weak.length > 0 ? (
            <ul>
              {row.weak.map((entry) => (
                <li key={entry.name}>
                  <span>{entry.name}</span>
                  <small>{`${Math.round(entry.record.accuracy * 100)}% lately`}</small>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
  )
}

// The stats for whoever's PIN this browser remembers. Luke can click a day to
// delete sessions from it (the endpoint checks his PIN too).
function PracticeStatsPage() {
  const person = usePracticePin()
  const [state, setState] = useState({ status: 'loading' })
  const [view, setView] = useState('time')
  const [pickedDay, setPickedDay] = useState(null)
  const canDelete = useCanVote()
  const hasAnswers = state.status === 'ready' && answerInsightRows(state.answers).length > 0

  useEffect(() => {
    if (!person) return undefined
    let cancelled = false
    Promise.all([lookUpPracticePin(person.pin), fetchAnswerStatsByPin(person.pin).catch(() => null)])
      .then(([found, answers]) => {
        if (!cancelled) setState(found ? { status: 'ready', days: found.days, answers } : { status: 'unknown' })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [person])

  return (
    <div style={pageShellStyle}>
      <SiteNav />
      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(20px, 3vw, 30px)' }}>
        <div className="practice-stats-heading">
          <h1 style={{ ...titleStyle, fontSize: 'clamp(30px, 4vw, 42px)', marginBottom: '16px' }}>{person ? person.name : 'Your Practice'}</h1>
          {person && hasAnswers ? <PracticeStatsSwitch view={view} onViewChange={setView} className="is-placed" /> : null}
        </div>
        {person ? null : <PracticePin />}
        <div className="surface-card student-notes-card" style={cardStyle}>
          {!person ? <p className="student-notes-status">Enter your PIN to see your practice.</p> : null}
          {person && state.status === 'loading' ? <p className="student-notes-status">Loading…</p> : null}
          {person && state.status === 'unknown' ? <p className="student-notes-status">{"That PIN isn't set up any more."}</p> : null}
          {person && state.status === 'error' ? <p className="student-notes-status">{"Practice couldn't be loaded right now."}</p> : null}
          {person && state.status === 'ready' ? <PracticeStats days={state.days} answers={state.answers} view={view} onViewChange={setView} onPickDay={canDelete ? setPickedDay : undefined} /> : null}
        </div>
        {canDelete && pickedDay ? (
          <PracticeDayDialog
            key={pickedDay}
            pin={person.pin}
            day={pickedDay}
            onDaysChange={(days) => setState((current) => ({ ...current, days }))}
            onClose={() => setPickedDay(null)}
          />
        ) : null}
      </section>
      <FloatingMetronome />
    </div>
  )
}

const JOURNAL_PAGE_SIZE = 20

function formatJournalTime(iso) {
  const date = new Date(iso)
  const day = date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${day}, ${time}`
}

// Journal entries, newest first, a page at a time (src/lib/practiceJournal.js).
function PracticeJournal({ entries }) {
  const [shown, setShown] = useState(JOURNAL_PAGE_SIZE)
  if (entries.length === 0) {
    return <p className="student-notes-status">No journal entries yet. When a session timer runs out, rate the session and add notes, and they show up here.</p>
  }
  return (
    <div className="practice-journal">
      <ol className="practice-journal-list">
        {entries.slice(0, shown).map((entry) => (
          <li className="practice-journal-entry" key={entry.id}>
            <div className="practice-journal-meta">
              <span className="practice-journal-tool">{PRACTICE_TOOL_LABELS[entry.tool] ?? entry.tool}</span>
              <time dateTime={entry.at}>{formatJournalTime(entry.at)}</time>
            </div>
            {JOURNAL_RATINGS.some(({ name }) => entry[name] != null) ? (
              <div className="practice-journal-ratings">
                {JOURNAL_RATINGS.filter(({ name }) => entry[name] != null).map(({ name, label }) => (
                  <span className={`practice-journal-rating is-${name}`} key={name}>
                    {label} <strong>{entry[name]}</strong>/5
                  </span>
                ))}
              </div>
            ) : null}
            {entry.notes ? <p className="practice-journal-notes">{entry.notes}</p> : null}
          </li>
        ))}
      </ol>
      {entries.length > shown ? (
        <button className="secondary-button practice-journal-more" type="button" onClick={() => setShown((count) => count + JOURNAL_PAGE_SIZE)}>
          Show older
        </button>
      ) : null}
    </div>
  )
}

// The journal for whoever's PIN this browser remembers. Luke can pick
// anyone's; everyone else sees only their own (the server enforces it).
function PracticeJournalPage() {
  const person = usePracticePin()
  const pin = person?.pin ?? null
  // Who's being looked at, and the list to pick from, belong to one PIN.
  const [picked, setPicked] = useState({ pin: null, slug: null })
  const viewing = picked.pin === pin ? picked.slug : null
  const [peopleState, setPeopleState] = useState({ pin: null, list: null })
  const people = peopleState.pin === pin ? peopleState.list : null
  const loadKey = `${pin}/${viewing ?? ''}`
  const [loaded, setLoaded] = useState({ key: null })
  const state = loaded.key === loadKey ? loaded : { status: 'loading' }

  useEffect(() => {
    document.title = 'Practice Journal · Luke Markham'
  }, [])

  useEffect(() => {
    if (!pin) return undefined
    let cancelled = false
    // Only Luke's PIN gets a list back.
    fetchJournalPeople(pin)
      .then((list) => {
        if (!cancelled) setPeopleState({ pin, list })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [pin])

  useEffect(() => {
    if (!pin) return undefined
    let cancelled = false
    const key = `${pin}/${viewing ?? ''}`
    fetchJournal(pin, viewing)
      .then((journal) => {
        if (!cancelled) setLoaded(journal ? { key, status: 'ready', ...journal } : { key, status: 'unknown' })
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [pin, viewing])

  return (
    <div style={pageShellStyle}>
      <SiteNav />
      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(20px, 3vw, 30px)' }}>
        <div style={metaStyle}>Practice Journal</div>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(30px, 4vw, 42px)', marginBottom: '16px' }}>
          {state.status === 'ready' ? state.name : person ? '\u00a0' : 'Your Journal'}
        </h1>
        {people?.length ? (
          <div className="practice-journal-picker">
            <select
              className="control-input"
              aria-label="Whose journal"
              value={viewing ?? ''}
              onChange={(event) => setPicked({ pin, slug: event.target.value || null })}
            >
              <option value="">My journal</option>
              {people.filter((entry) => entry.name !== person?.name).map((entry) => (
                <option key={entry.slug} value={entry.slug}>{entry.name}</option>
              ))}
            </select>
          </div>
        ) : null}
        {person ? null : <PracticePin />}
        <div className="surface-card student-notes-card" style={cardStyle}>
          {!person ? <p className="student-notes-status">Enter your PIN to see your journal.</p> : null}
          {person && state.status === 'loading' ? <p className="student-notes-status">Loading…</p> : null}
          {person && state.status === 'unknown' ? <p className="student-notes-status">{"That PIN isn't set up any more."}</p> : null}
          {person && state.status === 'error' ? <p className="student-notes-status">{"The journal couldn't be loaded right now."}</p> : null}
          {person && state.status === 'ready' ? <PracticeJournal key={viewing ?? ''} entries={state.entries} /> : null}
        </div>
      </section>
      <FloatingMetronome />
    </div>
  )
}

// A student's lesson notes, from the Google Doc Luke keeps for them (see
// netlify/lib/studentNotes.mjs). The address is the student's name, like
// /oliver-otto. Pages are unlisted: nothing links to them and search engines
// are asked to leave them out.
function StudentPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState({ status: 'loading' })
  const [practiceDays, setPracticeDays] = useState(null)
  const [practiceAnswers, setPracticeAnswers] = useState(null)
  const person = usePracticePin()
  const journalKey = person ? `${person.pin}/${slug}` : null
  const [journalState, setJournalState] = useState(null)
  const journal = journalState && journalState.key === journalKey ? journalState.found : null

  // Private: shown only to the student themselves and to Luke, which the
  // server decides from the PIN.
  useEffect(() => {
    if (!person) return undefined
    let cancelled = false
    fetchJournal(person.pin, slug)
      .then((found) => {
        if (!cancelled) setJournalState({ key: `${person.pin}/${slug}`, found })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [person, slug])

  useEffect(() => {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch(`/.netlify/functions/student-notes?slug=${encodeURIComponent(slug)}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (cancelled) return
        if (response.status === 404) setState({ status: 'missing' })
        else if (data.movedTo) navigate(`/${data.movedTo}`, { replace: true })
        else if (!response.ok) setState({ status: 'error', message: data.error })
        else setState({ status: 'ready', ...data })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [slug, navigate])

  useEffect(() => {
    if (state.status === 'ready') document.title = `${state.name} · Lesson Notes · Luke Markham`
  }, [state])

  useEffect(() => {
    let cancelled = false
    fetchStudentPractice(slug)
      .then((days) => {
        if (!cancelled) setPracticeDays(days)
      })
      .catch(() => {})
    fetchStudentAnswerStats(slug)
      .then((tools) => {
        if (!cancelled) setPracticeAnswers(tools)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [slug])

  if (state.status === 'missing') return <NotFoundPage />

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <div style={metaStyle}>Lesson Notes</div>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' }}>
          {state.status === 'ready' ? state.name : '\u00a0'}
        </h1>

        <div className="surface-card student-notes-card" style={cardStyle}>
          {state.status === 'loading' ? <p className="student-notes-status">Loading notes…</p> : null}
          {state.status === 'error' ? (
            <p className="student-notes-status">
              {"The notes couldn't be loaded right now."}
              {state.message ? ` (${state.message})` : ''}
            </p>
          ) : null}
          {state.status === 'ready' && !state.html ? (
            <p className="student-notes-status">Notes from your lessons will show up here.</p>
          ) : null}
          {state.status === 'ready' && state.html ? (
            // Built from an allowlist on the server; nothing from the Doc passes through as-is.
            <div className="student-notes" dangerouslySetInnerHTML={{ __html: state.html }} />
          ) : null}
        </div>

        {state.status === 'ready' && state.folder ? <StudentMaterials folder={state.folder} /> : null}

        {state.status === 'ready' && practiceDays ? (
          <div className="surface-card student-notes-card" style={cardStyle}>
            <h2 className="card-title">Practice</h2>
            <PracticeStats days={practiceDays} answers={practiceAnswers} />
          </div>
        ) : null}

        {state.status === 'ready' && journal ? (
          <div className="surface-card student-notes-card" style={cardStyle}>
            <h2 className="card-title">Practice Journal</h2>
            <PracticeJournal entries={journal.entries} />
          </div>
        ) : null}
      </section>

      <FloatingMetronome />
    </div>
  )
}

// The student's Drive folder of teaching materials, listed rather than framed
// so it matches the page. Everything opens in Drive.
function StudentMaterials({ folder }) {
  return (
    <div className="surface-card student-notes-card student-materials" style={cardStyle}>
      <div className="student-materials-header">
        <h2 className="card-title">Lesson Materials</h2>
        {folder.url ? (
          <a className="text-link" href={folder.url} target="_blank" rel="noopener noreferrer">Open in Google Drive</a>
        ) : null}
      </div>

      {folder.error ? <p className="student-notes-status">{folder.error}.</p> : null}
      {folder.entries?.length === 0 ? <p className="student-notes-status">Nothing here yet.</p> : null}
      {folder.entries?.length ? (
        <ul className="student-materials-list">
          {folder.entries.map((entry) => (
            <li key={entry.url}>
              <a href={entry.url} target="_blank" rel="noopener noreferrer">
                <span className="student-material-name">{entry.name}</span>
                <span className="student-material-meta">
                  <span className={`student-material-kind is-${entry.kind.toLowerCase().replace(/\s+/g, '-')}`}>{entry.kind}</span>
                  <span className="student-material-date">{entry.modified}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

// Bio, Credits and the Book List live in Google Docs Luke edits; the page reads its Doc
// through netlify/lib/docPages.mjs, built from an allowlist like a
// student's notes.
function DocPage({ page, title }) {
  const [state, setState] = useState({ status: 'loading' })

  useEffect(() => {
    document.title = `${title} · Luke Markham`
    let cancelled = false
    fetch(`/.netlify/functions/doc-page?page=${page}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (cancelled) return
        setState(response.ok ? { status: 'ready', ...data } : { status: 'error' })
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [page, title])

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' }}>{title}</h1>

        <div className="surface-card student-notes-card doc-page-card" style={cardStyle}>
          {state.status === 'loading' ? <p className="student-notes-status">Loading…</p> : null}
          {state.status === 'error' ? <p className="student-notes-status">{`The ${title.toLowerCase()} couldn't be loaded right now.`}</p> : null}
          {state.status === 'ready' && state.html ? (
            <div className="student-notes" dangerouslySetInnerHTML={{ __html: state.html }} />
          ) : null}
        </div>
      </section>
    </div>
  )
}

function GearShopPage() {
  useEffect(() => {
    document.title = 'Gear Shop · Luke Markham'
  }, [])

  return (
    <div style={pageShellStyle}>
      <SiteNav />
      <ReverbShopSection />
    </div>
  )
}

function ServicePage({ service }) {
  useEffect(() => {
    document.title = `${service.title} · Luke Markham`
  }, [service.title])

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' }}>{service.title}</h1>
        {service.copy.map((paragraph) => (
          <p style={{ ...mutedTextStyle, maxWidth: '680px', margin: '0 auto 20px' }} key={paragraph}>{paragraph}</p>
        ))}
        <a className="text-link" href={`mailto:luke@lukemarkham.com?subject=${encodeURIComponent(service.subject)}`}>{service.contact}</a>
      </section>
    </div>
  )
}

function ContactPage() {
  useEffect(() => {
    document.title = 'Contact · Luke Markham'
  }, [])

  return (
    <div style={pageShellStyle}>
      <SiteNav />

      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' }}>Contact</h1>
        <a className="text-link" href="mailto:luke@lukemarkham.com">Email Me</a>
      </section>
    </div>
  )
}

function NotFoundPage() {
  return (
    <div style={pageShellStyle}>
      <SiteNav />
      <section className="surface-panel" style={{ ...sectionStyle, padding: 'clamp(28px, 4vw, 42px)' }}>
        <h1 style={{ ...titleStyle, fontSize: 'clamp(26px, 3.2vw, 36px)' }}>Page not found</h1>
        <p style={introStyle}>
          {"There's nothing at this address. "}
          <Link className="text-link" to="/">Back to the home page</Link>
        </p>
      </section>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tempo-guessr" element={<RememberedSettings tool="tempo-guessr"><TempoGuessrPage /></RememberedSettings>} />
        <Route path="/metronome" element={<RememberedSettings tool="metronome"><MetronomePage /></RememberedSettings>} />
        <Route path="/fill-generator" element={<RememberedSettings tool="fill"><FillGeneratorPage /></RememberedSettings>} />
        <Route path="/sticking-generator" element={<RememberedSettings tool="sticking"><StickingGeneratorPage /></RememberedSettings>} />
        <Route path="/rudiments" element={<RememberedSettings tool="rudiments"><RudimentsPage /></RememberedSettings>} />
        <Route path="/independence" element={<RememberedSettings tool="independence"><IndependencePage /></RememberedSettings>} />
        <Route path="/sight-reading" element={<RememberedSettings tool="sight-reading"><SightReadingPage /></RememberedSettings>} />
        <Route path="/set-ups" element={<Navigate to="/sight-reading" replace />} />
        <Route path="/ear-training" element={<RememberedSettings tool="ear-training"><EarTrainerPage /></RememberedSettings>} />
        <Route path="/chord-progressions" element={<RememberedSettings tool="chord-progressions"><ChordProgressionsPage /></RememberedSettings>} />
        <Route path="/ii-vs" element={<Navigate to="/chord-progressions" replace />} />
        <Route path="/beats" element={<BeatsPage />} />
        <Route path="/video" element={<VideoPage />} />
        <Route path="/audio" element={<AudioPage />} />
        <Route path="/photography" element={<PhotographyPage />} />
        <Route path="/practice-stats" element={<PracticeStatsPage />} />
        <Route path="/journal" element={<PracticeJournalPage />} />
        <Route path="/bio" element={<DocPage key="bio" page="bio" title="Bio" />} />
        <Route path="/credits" element={<DocPage key="credits" page="credits" title="Credits" />} />
        <Route path="/gear-shop" element={<GearShopPage />} />
        <Route path="/used-gear" element={<Navigate to="/gear-shop" replace />} />
        <Route path="/contact" element={<ContactPage />} />
        {services.map((service) => (
          <Route path={service.path} element={<ServicePage key={service.path} service={service} />} key={service.path} />
        ))}
        <Route path="/book-list" element={<DocPage key="book-list" page="book-list" title="Book List" />} />
        <Route path="/about" element={<Navigate to="/bio" replace />} />
        <Route path="/:slug" element={<StudentPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <TwitchLiveCard />
    </BrowserRouter>
  )
}

export default App
