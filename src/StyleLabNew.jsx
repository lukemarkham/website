// Three more directions for /style-lab, from the Taste images added on
// 2026-10-14 that the first round didn't use: the Pluto poster (Orbit), the
// EVS yellow-on-black site (Index) and TURA (Quiet). Same home page copy as
// the live site: hero line, services, reviews.

import { useEffect, useState } from 'react'
import { reviews } from './data/reviews'
import nightA from './assets/hero-photos-optimized/IMG_20230805_203439.webp'
import nightB from './assets/hero-photos-optimized/IMG_20230805_203444.webp'
import './styleLabNew.css'

export const NEW_FONTS = 'https://fonts.googleapis.com/css2?family=Jost:wght@200;300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap'

const META = 'Freelance Musician • Drummer • Producer'
const HEADLINE = 'Drums, production, and musical support for artists who care about the details.'
const NAV = ['About', 'Video', 'Audio', 'Practice', 'Contact']
const SERVICES = [
  { title: 'Session Drumming', text: 'Remote and in-person tracking, parts shaped around the song.' },
  { title: 'Production & Editing', text: 'Arrangement, editing and programming for artists and producers.' },
  { title: 'Private Lessons', text: 'Stronger time, better feel, a more musical approach to the kit.' },
  { title: 'Live Performance', text: 'Prepared, adaptable drumming for dates, sets and rehearsals.' },
]
const SHORT = reviews.filter((r) => r.stars === 5 && r.quote.length < 190).slice(0, 3)
const pad = (n) => String(n).padStart(2, '0')

function Stars() {
  return <span className="sn-stars" aria-label="5 stars">★★★★★</span>
}

export function Orbit() {
  return (
    <div className="sn-orbit">
      <nav className="sn-orbit-nav">
        <span className="sn-orbit-mark">LM</span>
        <span className="sn-orbit-links">{NAV.map((item) => <a key={item}>{item}</a>)}</span>
        <a className="sn-orbit-login">Log In</a>
      </nav>

      <header className="sn-orbit-hero">
        <div className="sn-orbit-axis" aria-hidden="true" />
        <div className="sn-orbit-dots" aria-hidden="true">{Array.from({ length: 25 }, (_, i) => <i key={i} />)}</div>
        <div className="sn-orbit-num">01</div>
        <div className="sn-orbit-system" aria-hidden="true">
          <span className="sn-orbit-ring sn-orbit-ring-a" />
          <span className="sn-orbit-ring sn-orbit-ring-b" />
          <span className="sn-orbit-sun" />
          <span className="sn-orbit-moon" />
          <img src={nightB} alt="" />
        </div>
        <div className="sn-orbit-bars" aria-hidden="true"><i /><i /><i /></div>
        <p className="sn-orbit-meta">{META}</p>
        <h1>Luke Markham</h1>
        <p className="sn-orbit-line">{HEADLINE}</p>
        <div className="sn-orbit-tag"><span className="sn-orbit-ticks" />NEW YORK CITY</div>
      </header>

      <section className="sn-orbit-services">
        {SERVICES.map((service, index) => (
          <div key={service.title}>
            <span className="sn-orbit-dot" />
            <span className="sn-orbit-small">{pad(index + 2)}</span>
            <h3>{service.title}</h3>
            <p>{service.text}</p>
          </div>
        ))}
      </section>

      <section className="sn-orbit-reviews">
        <p className="sn-orbit-small">06 — Five stars on SoundBetter</p>
        {SHORT.slice(0, 2).map((review) => (
          <figure key={review.id}>
            <blockquote>{review.quote}</blockquote>
            <figcaption><Stars /> {review.source}</figcaption>
          </figure>
        ))}
      </section>
    </div>
  )
}

export function Index() {
  return (
    <div className="sn-index">
      <div className="sn-index-frame">
        <nav className="sn-index-nav">
          <span className="sn-index-mark"><i /><i /><i /><b>LUKE<br />MARKHAM</b></span>
          <span className="sn-index-links">{NAV.slice(0, 3).map((item, i) => <a key={item} className={i === 0 ? 'on' : ''}>{item}</a>)}</span>
          <span className="sn-index-links sn-index-right">{NAV.slice(3).map((item) => <a key={item}>{item}</a>)}<a>Log In</a></span>
        </nav>

        <header className="sn-index-hero" style={{ backgroundImage: `url(${nightA})` }}>
          <div className="sn-index-hero-copy">
            <p className="sn-index-count">01<sup>04</sup></p>
            <h1>Drums.<br />Production.<br />Detail.</h1>
            <p className="sn-index-sub">{HEADLINE}</p>
          </div>
          <aside className="sn-index-card">
            <span>12+</span>
            <p>years in sessions, stages and lessons</p>
            <b>→</b>
          </aside>
        </header>

        <section className="sn-index-list">
          <ol>
            {SERVICES.map((service, index) => (
              <li key={service.title}><span>{pad(index + 1)}</span>{service.title}<em>{service.text}</em></li>
            ))}
          </ol>
          <div className="sn-index-heading">
            <p>Since 2013</p>
            <h2>What<br />I Do</h2>
            <p>{META}</p>
          </div>
        </section>

        <section className="sn-index-reviews">
          <span className="sn-index-ghost">02</span>
          <div className="sn-index-rail">{SHORT.map((r, i) => <span key={r.id} className={i === 0 ? 'on' : ''}>{pad(i + 1)}</span>)}</div>
          <div>
            <h2>Five stars, every time.</h2>
            <blockquote>“{SHORT[0]?.quote}”</blockquote>
            <p className="sn-index-who"><Stars /> {SHORT[0]?.source} · SoundBetter</p>
          </div>
        </section>

        <footer className="sn-index-foot">
          <span>© 2026</span>
          <span>Instagram · YouTube · Twitch</span>
          <span>NEW YORK CITY</span>
        </footer>
      </div>
    </div>
  )
}

function shuffled(list) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Every 5-star review in a random order, crossfading every 8 seconds like the
// live gallery; pauses while the pointer is over it.
function QuietReviews() {
  const [list] = useState(() => shuffled(reviews.filter((r) => r.stars === 5)))
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (paused || list.length < 2) return undefined
    const id = window.setInterval(() => setIndex((i) => (i + 1) % list.length), 8000)
    return () => window.clearInterval(id)
  }, [paused, list.length, index])
  const go = (step) => setIndex((i) => (i + step + list.length) % list.length)
  return (
    <div className="sn-quiet-gallery" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="sn-quiet-slides">
        {list.map((review, i) => (
          <figure key={review.id} className={i === index ? 'on' : ''} aria-hidden={i !== index}>
            <blockquote className={review.quote.length > 220 ? 'long' : ''}>{review.quote}</blockquote>
            <figcaption><Stars /> {review.source}</figcaption>
          </figure>
        ))}
      </div>
      <div className="sn-quiet-controls">
        <button type="button" onClick={() => go(-1)} aria-label="Previous review">←</button>
        <span className="sn-quiet-dots">
          {list.map((review, i) => (
            <button key={review.id} type="button" className={i === index ? 'on' : ''} onClick={() => setIndex(i)} aria-label={`Review ${i + 1}`} />
          ))}
        </span>
        <button type="button" onClick={() => go(1)} aria-label="Next review">→</button>
      </div>
    </div>
  )
}

export function Quiet() {
  return (
    <div className="sn-quiet">
      <header className="sn-quiet-hero">
        <img className="sn-quiet-photo" src={nightB} alt="" />
        <nav className="sn-quiet-nav">
          <span className="sn-quiet-links">{NAV.map((item) => <a key={item}>{item}</a>)}<a>Log In</a></span>
        </nav>
        <div className="sn-quiet-title">
          <h1>LUKE MARKHAM</h1>
          <p className="sn-quiet-small sn-quiet-meta">{META}</p>
        </div>
      </header>

      <section className="sn-quiet-section">
        <h2>{HEADLINE}</h2>
        <div className="sn-quiet-services">
          {SERVICES.map((service) => (
            <div key={service.title}>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="sn-quiet-section">
        <p className="sn-quiet-small">Five stars on SoundBetter</p>
        <QuietReviews />
        <a className="sn-quiet-button">Work with Luke</a>
      </section>
    </div>
  )
}
