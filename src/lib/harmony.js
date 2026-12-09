// Music theory helpers for the progression ear trainer: key spelling, chord
// voicings with voice leading, and a forgiving parser for typed answers.

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B']

// Keys are limited to the ones players actually read, each with the accidental
// preference that makes its borrowed chords spell sensibly.
export const KEYS = [
  { name: 'C', pc: 0, accidental: 'flat' },
  { name: 'D♭', pc: 1, accidental: 'flat' },
  { name: 'D', pc: 2, accidental: 'sharp' },
  { name: 'E♭', pc: 3, accidental: 'flat' },
  { name: 'E', pc: 4, accidental: 'sharp' },
  { name: 'F', pc: 5, accidental: 'flat' },
  { name: 'G♭', pc: 6, accidental: 'flat' },
  { name: 'G', pc: 7, accidental: 'sharp' },
  { name: 'A♭', pc: 8, accidental: 'flat' },
  { name: 'A', pc: 9, accidental: 'sharp' },
  { name: 'B♭', pc: 10, accidental: 'flat' },
  { name: 'B', pc: 11, accidental: 'sharp' },
]

export const CHORD_INTERVALS = {
  // Plain triads plant the key centre, and they are the everyday chords of
  // the pop progressions, along with the add9s that colour them.
  maj: [0, 4, 7],
  min: [0, 3, 7],
  add9: [0, 4, 7, 14],
  madd9: [0, 3, 7, 14],
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  maj13: [0, 4, 7, 11, 14, 21],
  'maj7#11': [0, 4, 11, 14, 18],
  6: [0, 4, 7, 9],
  69: [0, 4, 7, 9, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  m11: [0, 3, 7, 10, 14, 17],
  m6: [0, 3, 7, 9],
  m69: [0, 3, 7, 9, 14],
  mMaj7: [0, 3, 7, 11, 14],
  7: [0, 4, 7, 10],
  9: [0, 4, 7, 10, 14],
  13: [0, 4, 7, 10, 14, 21],
  '7#11': [0, 4, 10, 14, 18],
  '7b9': [0, 4, 7, 10, 13],
  '7b13': [0, 4, 7, 10, 14, 20],
  '7alt': [0, 4, 8, 10, 13],
  '7sus4': [0, 5, 7, 10, 14],
  '13sus4': [0, 5, 7, 10, 14, 21],
  'ø7': [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
}

// Suffix printed after a roman numeral, where lowercase already implies minor.
const ROMAN_SUFFIX = {
  maj: '',
  min: '',
  add9: 'add9',
  madd9: '(add9)',
  maj7: 'maj7',
  maj9: 'maj9',
  maj13: 'maj13',
  'maj7#11': 'maj7♯11',
  6: '6',
  69: '6/9',
  m7: '7',
  m9: '9',
  m11: '11',
  m6: '6',
  m69: '6/9',
  mMaj7: '(maj7)',
  7: '7',
  9: '9',
  13: '13',
  '7#11': '7♯11',
  '7b9': '7♭9',
  '7b13': '7♭13',
  '7alt': '7alt',
  '7sus4': '7sus4',
  '13sus4': '13sus',
  'ø7': 'ø7',
  dim7: '°7',
}

// Suffix printed after a letter name, where minor has to be spelled out.
const SYMBOL_SUFFIX = {
  ...ROMAN_SUFFIX,
  min: 'm',
  madd9: 'm(add9)',
  m7: 'm7',
  m9: 'm9',
  m11: 'm11',
  m6: 'm6',
  m69: 'm6/9',
  mMaj7: 'm(maj7)',
}

const QUALITY_FAMILY = {
  maj: 'major',
  min: 'minor',
  add9: 'major',
  madd9: 'minor',
  maj7: 'major',
  maj9: 'major',
  maj13: 'major',
  'maj7#11': 'major',
  6: 'major',
  69: 'major',
  m7: 'minor',
  m9: 'minor',
  m11: 'minor',
  m6: 'minor',
  m69: 'minor',
  mMaj7: 'minMaj',
  7: 'dominant',
  9: 'dominant',
  13: 'dominant',
  '7#11': 'dominant',
  '7b9': 'dominant',
  '7b13': 'dominant',
  '7alt': 'dominant',
  '7sus4': 'sus',
  '13sus4': 'sus',
  'ø7': 'halfDim',
  dim7: 'dim',
}

export const FAMILY_LABELS = {
  major: 'major 7th',
  minor: 'minor 7th',
  minMaj: 'minor-major 7th',
  dominant: 'dominant',
  sus: 'suspended dominant',
  halfDim: 'half-diminished',
  dim: 'diminished',
}

// A family is named after the seventh that defines it, but the sixth chords sit
// in those families without ever playing that seventh — a 6 or a 6/9 has to be
// described as what was actually voiced.
const QUALITY_LABELS = {
  maj: 'major triad',
  min: 'minor triad',
  add9: 'major add9',
  madd9: 'minor add9',
  6: 'major 6th',
  69: 'major 6/9',
  m6: 'minor 6th',
  m69: 'minor 6/9',
}

export function qualityLabel(family, quality) {
  return QUALITY_LABELS[quality] ?? FAMILY_LABELS[family]
}

const ROMAN_DEGREES = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 }
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11]

export function noteName(pc, accidental) {
  const names = accidental === 'sharp' ? SHARP_NAMES : FLAT_NAMES
  return names[((pc % 12) + 12) % 12]
}

// Minor keys are not spelled like their major namesakes: F♯ minor, C♯ minor and
// G♯ minor are what players read, never G♭, D♭ or A♭ minor.
const MINOR_SHARP_KEYS = new Set([1, 6, 8])

export function keyForMode(key, tonic) {
  if (tonic !== 'minor') {
    return { ...key, label: `${key.name} major` }
  }
  const accidental = MINOR_SHARP_KEYS.has(key.pc) ? 'sharp' : key.accidental
  const name = noteName(key.pc, accidental)
  return { ...key, accidental, name, label: `${name} minor` }
}

export function romanLabel(chord) {
  return `${chord.numeral}${ROMAN_SUFFIX[chord.quality] ?? ''}`
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PITCHES = [0, 2, 4, 5, 7, 9, 11]
// Theoretically correct but unread in a chord chart: nobody writes F♭maj7.
const AWKWARD_SPELLINGS = new Set(['F♭', 'C♭', 'E♯', 'B♯'])

// The roman numeral, not the key signature, decides the letter: ♭II in A major
// is B♭, never A♯, and ♯i°7 in C is C♯°7, never D♭°7.
function rootName(chord, key) {
  const pc = (key.pc + chord.root) % 12
  const degree = ROMAN_DEGREES[chord.numeral.replace(/[^IViv]/g, '').toLowerCase()]
  if (degree === undefined) return noteName(pc, key.accidental)

  const letterIndex = (LETTERS.indexOf(key.name[0]) + degree) % 7
  const natural = LETTER_PITCHES[letterIndex]
  const offset = (((pc - natural + 18) % 12)) - 6
  if (Math.abs(offset) > 1) return noteName(pc, key.accidental)

  const spelled = `${LETTERS[letterIndex]}${offset === 1 ? '♯' : offset === -1 ? '♭' : ''}`
  return AWKWARD_SPELLINGS.has(spelled) ? noteName(pc, key.accidental) : spelled
}

export function chordSymbol(chord, key) {
  return `${rootName(chord, key)}${SYMBOL_SUFFIX[chord.quality] ?? ''}`
}

export function familyOf(quality) {
  return QUALITY_FAMILY[quality] ?? 'major'
}

// ---------------------------------------------------------------- shades ---

// Chords that stand in for one another without changing what the chord does.
// The weights keep the everyday voicings common and the colours occasional.
const SHADE_POOLS = {
  major: [['maj9', 4], ['maj7', 4], ['maj13', 2], ['69', 1], ['6', 1]],
  minor: [['m9', 4], ['m7', 3], ['m11', 2]],
  // A minor tonic can trade its seventh for a major sixth. It only works as a
  // resting chord, though: a ii or a iv wants the seventh that says where the
  // progression is going.
  minorTonic: [['m9', 4], ['m7', 2], ['m11', 2], ['m69', 2]],
  dominant: [['13', 3], ['9', 3], ['7', 2]],
  // A dominant heading for another dominant can take the lydian ♯11. It is
  // the occasional colour rather than the everyday one, so the natural 13
  // still leads the pool.
  lydianDominant: [['13', 3], ['9', 3], ['7', 2], ['7#11', 1]],
  darkDominant: [['7b9', 4], ['7b13', 3], ['7', 2], ['7alt', 1]],
}

// Only the workaday qualities get shaded. Anything not listed here — a 6/9
// ending, a lydian ♯11, a suspended V, a minor-major line cliché — is on the
// chart for its own particular sound and is left exactly as written.
const SHADE_POOL_FOR = {
  maj7: 'major',
  maj9: 'major',
  maj13: 'major',
  m7: 'minor',
  m9: 'minor',
  m11: 'minor',
  m69: 'minor',
  7: 'dominant',
  9: 'dominant',
  13: 'dominant',
  '7b9': 'darkDominant',
  '7b13': 'darkDominant',
  '7alt': 'darkDominant',
}

// Pop progressions are shaded in their own colours: mostly plain triads, an
// add9 now and then, and the odd seventh on a tonic or a minor chord. A V or
// a ♭VII stays a triad or an add9, since a seventh there would turn it into a
// dominant, which is a different answer.
const POP_SHADE_POOLS = {
  // I and IV.
  popTonic: [['maj', 6], ['add9', 3], ['maj7', 1]],
  popMajor: [['maj', 7], ['add9', 2]],
  popMinor: [['min', 6], ['madd9', 2], ['m7', 2]],
}

function popPoolFor(chord) {
  if (chord.quality === 'maj' || chord.quality === 'add9') {
    return chord.root === 0 || chord.root === 5 ? 'popTonic' : 'popMajor'
  }
  if (chord.quality === 'min' || chord.quality === 'madd9' || chord.quality === 'm7') {
    return 'popMinor'
  }
  return null
}

const MINOR_TARGETS = new Set(['minor', 'minMaj', 'halfDim'])

// A dominant falling a fifth into a minor chord — V/vi, V/ii, the V of a minor
// key — wants a dark ninth or thirteenth. Its natural 13 is the major third of
// the chord it is resolving to, which is the one note that chord has just left
// behind. A IV13 sitting next to a minor tonic is a different animal: that is
// modal, not a resolution, so only the fifth counts here.
function resolvesToMinor(chords, index) {
  const next = chords[(index + 1) % chords.length]
  const step = ((((next.root - chords[index].root) % 12) + 12) % 12)
  return step === 5 && MINOR_TARGETS.has(familyOf(next.quality))
}

const DOMINANT_TARGETS = new Set(['dominant', 'sus'])

// The other side of that coin. A dominant falling a fifth into another
// dominant — V/V, and the links of a III7–VI7–II7–V7 chain — can take a ♯11,
// which is the sound of "Take the A Train". It works there because the chord
// it is resolving to is major: the natural 13 is that chord's major third and
// the ♯11 leans on it from a semitone below. Over a V resolving home the same
// note is the ♯11 of the tonic's own dominant, which is a different, more
// unsettled sound than this trainer's plain V is asking for.
function resolvesToDominant(chords, index) {
  const next = chords[(index + 1) % chords.length]
  const step = ((((next.root - chords[index].root) % 12) + 12) % 12)
  return step === 5 && DOMINANT_TARGETS.has(familyOf(next.quality))
}

// The sixth a m6/9 puts on the tonic is the note an Aeolian progression flats,
// so a minor key built on a ♭VI keeps its seventh instead.
function minorTonicPool(progression, chord) {
  if (progression.tonic !== 'minor' || chord.numeral !== 'i' || chord.root !== 0) return null
  if (progression.chords.some((item) => item.root === 8)) return null
  return 'minorTonic'
}

function pickWeighted(options) {
  let roll = Math.random() * options.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [value, weight] of options) {
    roll -= weight
    if (roll < 0) return value
  }
  return options[options.length - 1][0]
}

// Re-colour a progression's extensions for a single hearing, so the same
// changes arrive as Imaj7 one time and Imaj9 the next. The ear is meant to
// learn the function, not one memorised voicing, and grading only ever asks
// for the family — so every shade here is still a correct answer. Progressions
// marked `fixed` name their qualities in the title and keep them.
export function shadeProgression(progression) {
  if (progression.fixed) return progression.chords
  if (progression.style === 'pop') {
    return progression.chords.map((chord) => {
      const pool = popPoolFor(chord)
      return pool ? { ...chord, quality: pickWeighted(POP_SHADE_POOLS[pool]) } : chord
    })
  }
  return progression.chords.map((chord, index) => {
    const pool = SHADE_POOL_FOR[chord.quality]
    if (!pool) return chord
    let resolved = pool
    if (pool === 'dominant' && resolvesToMinor(progression.chords, index)) {
      resolved = 'darkDominant'
    } else if (pool === 'dominant' && resolvesToDominant(progression.chords, index)) {
      resolved = 'lydianDominant'
    } else if (pool === 'minor') {
      resolved = minorTonicPool(progression, chord) ?? pool
    }
    return { ...chord, quality: pickWeighted(SHADE_POOLS[resolved]) }
  })
}

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

// --------------------------------------------------------------- voicing ---

// The note the name is a promise about. An 11th chord that loses its 11th is a
// 9th chord under another name, which is how a m9 and a m11 come to sound like
// the same chord, so this tone is never dropped and the voicing prefers to put
// it on top where it is the sound of the chord rather than an inner detail.
const COLOUR_TONE = {
  add9: 14,
  madd9: 14,
  maj9: 14,
  maj13: 21,
  'maj7#11': 18,
  69: 14,
  m9: 14,
  m11: 17,
  m69: 14,
  mMaj7: 14,
  9: 14,
  13: 21,
  '7#11': 18,
  '7b9': 13,
  '7b13': 20,
  '7alt': 13,
  '7sus4': 14,
  '13sus4': 21,
}

// Keep four voices at most, dropping the fifth first — the note that carries
// the least information in a jazz voicing — and then the plainest of what is
// left. The colour tone stays whatever else goes.
// Triads and add9s are pop voicings, played with the root in the hand: without
// it a C triad is two notes and a Cadd9 is an E minor chord.
const KEEPS_ROOT = new Set(['maj', 'min', 'add9', 'madd9'])

function upperStructure(intervals, colour, quality) {
  const upper = KEEPS_ROOT.has(quality) ? [...intervals] : intervals.slice(1)
  const droppable = (test) => upper.findIndex((interval) => interval !== colour && test(interval))
  while (upper.length > 4) {
    const fifth = droppable((interval) => interval % 12 === 7)
    const index = fifth === -1 ? droppable(() => true) : fifth
    if (index === -1) break
    upper.splice(index, 1)
  }
  return upper
}

function stackFrom(pitchClasses, lowest) {
  const notes = []
  let previous = lowest - 1
  pitchClasses.forEach((pc) => {
    let note = lowest + (((pc - lowest) % 12) + 12) % 12
    while (note <= previous) note += 12
    notes.push(note)
    previous = note
  })
  return notes
}

// Voice leading is voice by voice: the top note of one chord moves to the top
// note of the next, and the ear follows that line whatever happens underneath.
// Measuring nearest neighbours instead flatters a voicing that keeps a couple
// of common tones while hurling the melody an octave, which is most of what
// makes a computed voicing sound computed.
function voiceLeadingCost(previous, candidate) {
  if (!previous || previous.length === 0) return 0
  const paired = Math.min(previous.length, candidate.length)
  let movement = 0
  let widest = 0
  for (let voice = 1; voice <= paired; voice += 1) {
    const step = Math.abs(previous[previous.length - voice] - candidate[candidate.length - voice])
    // A pianist steps the melody and leaps only on purpose, so the top voice is
    // held to a tighter line than the inner parts.
    movement += voice === 1 && step > 4 ? step + (step - 4) * 2 : step
    widest = Math.max(widest, step)
  }
  // A voice arriving or leaving is a change of texture rather than a move, and
  // one part leaping while the others hold is the other giveaway.
  const texture = Math.abs(previous.length - candidate.length) * 1.5
  const leap = widest > 7 ? (widest - 7) * 2 : 0
  return (movement + texture + leap) / paired
}

// Try every inversion at every sensible starting octave and keep whichever
// voicing moves least from the previous chord while staying in a warm register.
export function voiceChord(rootPc, quality, previous) {
  const intervals = CHORD_INTERVALS[quality] ?? CHORD_INTERVALS.maj7
  const colour = COLOUR_TONE[quality]
  const colourPc = colour === undefined ? null : (rootPc + colour) % 12
  // Sorted, so that rotating gives the chord's inversions in close position.
  // Stacking the intervals in the order they are written instead spreads a
  // voicing over an octave and a half — every rotation of it is wide, so no
  // compact shape is ever considered.
  const pitchClasses = [...new Set(upperStructure(intervals, colour, quality).map((i) => (rootPc + i) % 12))]
    .sort((a, b) => a - b)
  const center = 65
  let best = null
  let bestCost = Infinity

  for (let rotation = 0; rotation < pitchClasses.length; rotation += 1) {
    const rotated = [...pitchClasses.slice(rotation), ...pitchClasses.slice(0, rotation)]
    for (let lowest = 52; lowest <= 68; lowest += 1) {
      const candidate = stackFrom(rotated, lowest)
      if (candidate[candidate.length - 1] > 84) continue
      const mean = candidate.reduce((sum, note) => sum + note, 0) / candidate.length
      // Once a chord has somewhere to move from, the line matters more than the
      // register: a strong pull to the middle of the keyboard is what makes a
      // voicing jump back to where it started rather than carry on.
      const anchor = previous ? 0.12 : 0.35
      // A hand covers a tenth at a stretch. Past that a voicing stops being
      // something a player would reach for and starts sounding spread out.
      const span = candidate[candidate.length - 1] - candidate[0]
      const spread = span > 12 ? (span - 12) * 1.1 : 0
      // Nudged, not forced: an extension sings in the top voice, but a line
      // that would have to leap to put it there is the worse trade.
      const topPc = ((candidate[candidate.length - 1] % 12) + 12) % 12
      const buried = colourPc !== null && topPc !== colourPc ? 2.2 : 0
      const cost =
        voiceLeadingCost(previous, candidate) + Math.abs(mean - center) * anchor + spread + buried
      if (cost < bestCost) {
        bestCost = cost
        best = candidate
      }
    }
  }

  return best ?? stackFrom(pitchClasses, 60)
}

// A loop has no first chord: every time round but the first, the opening chord
// follows the closing one. Voicing the progression twice — once to find where it
// ends, then again with that ending as the chord before the first — settles the
// seam, and repeating until nothing moves keeps the two ends agreeing. It also
// means the run-in and the repeats use the same voicings, instead of the first
// chord quietly changing shape once the loop comes round.
export function voiceProgression(rootPitches, chords) {
  const chain = (seed) => {
    let previous = seed
    return chords.map((chord, index) => {
      previous = voiceChord(rootPitches[index], chord.quality, previous)
      return previous
    })
  }
  const same = (a, b) => a.every((voicing, index) => voicing.join() === b[index].join())
  // Movement all the way round, seam included, so a progression whose voicings
  // never settle is judged on the whole cycle rather than taken as it comes.
  const cycleCost = (voicings) => voicings.reduce(
    (sum, voicing, index) =>
      sum + voiceLeadingCost(voicings[(index + voicings.length - 1) % voicings.length], voicing),
    0,
  )

  let voicings = chain(null)
  let best = voicings
  let bestCost = cycleCost(voicings)
  for (let pass = 0; pass < 4; pass += 1) {
    const next = chain(voicings[voicings.length - 1])
    const cost = cycleCost(next)
    if (cost < bestCost) {
      best = next
      bestCost = cost
    }
    if (same(next, voicings)) break
    voicings = next
  }
  return best
}

// The key centre is planted, not played: a plain triad in root position, in the
// same register every time, so it never doubles as a hint about the voicing of
// the chord it introduces.
export function triadVoicing(rootPc, tonic) {
  const root = 55 + ((((rootPc - 55) % 12) + 12) % 12)
  return [root, root + (tonic === 'minor' ? 3 : 4), root + 7]
}

export function bassNote(rootPc, low = 36) {
  return low + ((((rootPc - low) % 12) + 12) % 12)
}

// ---------------------------------------------------------- answer input ---

const ROMAN_PATTERN = /^([b♭#♯]*)([IViv]+)(.*)$/
const ARABIC_PATTERN = /^([b♭#♯]*)([1-7])(.*)$/
const SYMBOL_PATTERN = /^([A-Ga-g])(.*)$/
const LETTER_PITCH = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }

// A run of accidentals after a letter name is not all the root's. "G♯♭13" is a
// sharp root carrying a flat thirteenth, and taking the whole run for the root
// cancels the two out and answers on G natural. The accidental that belongs to
// the chord rather than to the root is the one whose direction differs from
// the root's — or, where they agree, the second of a pair with a degree behind
// it, since "B♭♭9" is a flat ninth far more often than it is a double flat.
function splitAccidental(text) {
  const [, run, rest] = text.match(/^([b♭#♯]*)(.*)$/)
  if (run.length < 2) return [run, rest]
  const isFlat = (character) => character === 'b' || character === '♭'
  let taken = 1
  while (taken < run.length && isFlat(run[taken]) === isFlat(run[0])) taken += 1
  if (taken > 1 && /^\d/.test(run.slice(taken) + rest)) taken = 1
  return [run.slice(0, taken), run.slice(taken) + rest]
}

function accidentalShift(text) {
  let shift = 0
  for (const character of text) {
    if (character === 'b' || character === '♭') shift -= 1
    if (character === '#' || character === '♯') shift += 1
  }
  return shift
}

function normalizeSuffix(raw) {
  return raw
    .replace(/[△Δ∆^]/g, 'maj')
    .replace(/[øØ]/g, 'm7b5')
    .replace(/[°º]/g, 'dim')
    .replace(/maj/gi, 'maj')
    .replace(/min/gi, 'min')
    .replace(/M(?=\d)/g, 'maj')
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[()\s.,/]/g, '')
    .toLowerCase()
}

function familyFromSuffix(raw, numeralIsLower) {
  const normalized = normalizeSuffix(raw)
  // "ma7" and "ma9" are the everyday chart spelling of a major 7th, so the m
  // that means minor is the one followed by neither "aj" nor a degree.
  const explicitMinor = /^(min|m(?!aj|a\d)|-)/.test(normalized)
  const hasMajor = /maj|ma7|ma9/.test(normalized)

  if (/m7b5|min7b5|-7b5|halfdim|halfdiminished/.test(normalized)) return 'halfDim'
  if (/dim|o7/.test(normalized)) return 'dim'
  if (/sus/.test(normalized)) return 'sus'
  if (hasMajor) return explicitMinor || numeralIsLower ? 'minMaj' : 'major'
  if (explicitMinor) return 'minor'
  // A lowercase roman numeral already says "minor", so "ii7" is a minor 7th
  // while "V7" is a dominant. Bare uppercase numerals stay unspecified because
  // "V" could reasonably mean either a triad or a dominant 7th.
  if (numeralIsLower) return 'minor'
  if (/^(add|2$|6|69)/.test(normalized)) return 'major'
  if (normalized === '') return null
  if (/alt|dom|\d/.test(normalized)) return 'dominant'
  return null
}

// Spellings that name an exact extension. The function is what the answer is
// graded on, so this only ever has to recognise a spelling that was typed —
// never guess at one that wasn't.
const QUALITY_SPELLINGS = {
  maj7: ['maj7', 'maj', 'ma7', 'major7', 'major'],
  maj9: ['maj9', 'ma9', 'major9'],
  maj13: ['maj13', 'ma13', 'major13'],
  'maj7#11': ['maj7#11', 'maj9#11', 'maj#11'],
  min: ['m'],
  add9: ['add9', 'add2', '2'],
  madd9: ['madd9', 'madd2', 'm2'],
  6: ['6'],
  69: ['69', '6add9'],
  m7: ['m7'],
  m9: ['m9'],
  m11: ['m11'],
  m6: ['m6'],
  m69: ['m69', 'm6add9'],
  mMaj7: ['mmaj7', 'mmaj9', 'mmaj'],
  7: ['7', 'dom7', 'dom'],
  9: ['9'],
  13: ['13'],
  '7#11': ['7#11', '9#11', '13#11', '#11'],
  '7b9': ['7b9', 'b9'],
  '7b13': ['7b13', 'b13', '7#5'],
  '7alt': ['7alt', 'alt', '7#9', '7b9#9'],
  '7sus4': ['7sus4', '7sus', 'sus4', 'sus'],
  '13sus4': ['13sus4', '13sus', 'sus13'],
  'ø7': ['m7b5', 'halfdim', 'halfdiminished'],
  dim7: ['dim7', 'dim', 'o7'],
}

const QUALITY_BY_SPELLING = new Map(
  Object.entries(QUALITY_SPELLINGS).flatMap(([quality, spellings]) =>
    spellings.map((spelling) => [spelling, quality])),
)

// A lowercase roman numeral carries the minor on its own, so "ii9" has to be
// read as m9 before it is read as a bare 9.
function qualityFromSuffix(raw, numeralIsLower) {
  const normalized = normalizeSuffix(raw)
    .replace(/^minor/, 'm')
    .replace(/^min/, 'm')
    .replace(/^-/, 'm')
    // "ø7" expands to "m7b5" and leaves its own 7 hanging off the end.
    .replace(/^m7b57$/, 'm7b5')
  if (normalized === '') return null
  const minorFirst = numeralIsLower ? QUALITY_BY_SPELLING.get(`m${normalized}`) : null
  return minorFirst ?? QUALITY_BY_SPELLING.get(normalized) ?? null
}

// The right-hand side of a slash: a roman numeral or a named chord makes this a
// secondary dominant, while a bare letter is just a bass note under a slash
// chord and leaves the chord itself to be graded.
function parseSecondaryTarget(text, tonicPc) {
  const roman = text.match(ROMAN_PATTERN)
  if (roman) {
    const degree = ROMAN_DEGREES[roman[2].toLowerCase()]
    if (degree !== undefined) {
      return (((MAJOR_SCALE[degree] + accidentalShift(roman[1])) % 12) + 12) % 12
    }
  }

  const arabic = text.match(ARABIC_PATTERN)
  if (arabic) {
    return (((MAJOR_SCALE[Number(arabic[2]) - 1] + accidentalShift(arabic[1])) % 12) + 12) % 12
  }

  const symbol = text.match(SYMBOL_PATTERN)
  if (symbol) {
    const [accidental, rest] = splitAccidental(symbol[2])
    if (rest === '') return null
    const pc = LETTER_PITCH[symbol[1].toLowerCase()] + accidentalShift(accidental)
    return ((((pc - tonicPc) % 12) + 12) % 12)
  }

  return null
}

function parseToken(token, tonicPc) {
  // "6/9" is one chord name, not a chord over a bass note, so it has to be
  // spelled out before the slash means what it usually means.
  const text = token.replace(/6\s*\/\s*9/g, '69')
  const slash = text.match(/^([^/]+)\/(.+)$/)
  if (slash) {
    const target = parseSecondaryTarget(slash[2], tonicPc)
    const chord = parseToken(slash[1], tonicPc)
    if (target === null || chord.root === null) {
      return { ...chord, token }
    }
    return {
      token,
      root: (chord.root + target) % 12,
      // "V/ii" names a dominant even without the 7 written in.
      family: chord.family ?? 'dominant',
      quality: chord.quality,
    }
  }

  const roman = text.match(ROMAN_PATTERN)
  if (roman) {
    const degree = ROMAN_DEGREES[roman[2].toLowerCase()]
    if (degree !== undefined) {
      const root = (((MAJOR_SCALE[degree] + accidentalShift(roman[1])) % 12) + 12) % 12
      const lower = roman[2] === roman[2].toLowerCase()
      return {
        token,
        root,
        family: familyFromSuffix(roman[3], lower),
        quality: qualityFromSuffix(roman[3], lower),
        bare: normalizeSuffix(roman[3]) === '',
      }
    }
  }

  const arabic = text.match(ARABIC_PATTERN)
  if (arabic) {
    const root = (((MAJOR_SCALE[Number(arabic[2]) - 1] + accidentalShift(arabic[1])) % 12) + 12) % 12
    return {
      token,
      root,
      family: familyFromSuffix(arabic[3]),
      quality: qualityFromSuffix(arabic[3]),
      bare: normalizeSuffix(arabic[3]) === '',
    }
  }

  const symbol = text.match(SYMBOL_PATTERN)
  if (symbol) {
    const [accidental, suffix] = splitAccidental(symbol[2])
    const pc = LETTER_PITCH[symbol[1].toLowerCase()] + accidentalShift(accidental)
    const root = ((((pc - tonicPc) % 12) + 12) % 12)
    return {
      token,
      root,
      family: familyFromSuffix(suffix),
      quality: qualityFromSuffix(suffix),
      bare: normalizeSuffix(suffix) === '',
    }
  }

  return { token, root: null, family: null, quality: null }
}

export function parseAnswer(text, tonicPc, single = false) {
  const separated = text
    // "V7 of ii" is the spoken form of "V7/ii", and has to be read before any
    // spaces are taken away from it.
    .replace(/\s*\bof\b\s*/gi, '/')
    .replace(/[|→>–—]+/g, ' ')
  // A question asks for one chord at a time, so a space left in that answer is
  // someone typing "E maj7" rather than naming a second chord.
  return (single ? separated.replace(/\s+/g, '') : separated)
    .split(/[\s,]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => parseToken(part, tonicPc))
}

// A chord is worth three points: one for hearing where the root moved, two for
// naming what the chord does, three for naming the exact extension as well.
// They are graded apart because they are different things to hear — any major
// tonic answers a major tonic, whether it sounded as maj7, maj9, maj13 or 6/9,
// so the family is what earns the chord and the extension is what tops it up.
export const POINTS_PER_CHORD = 3

// In a pop chart a bare numeral or letter is a triad: "IV" or "F" is the
// major chord and "vi" or "Am" the minor one, so over a pop chord that is
// what it names. Over a jazz chord a bare uppercase numeral stays unsaid,
// since "V" could as well mean the dominant seventh.
const POP_QUALITIES = new Set(['maj', 'min', 'add9', 'madd9'])

function readBare(token, chord) {
  if (!token.bare || !POP_QUALITIES.has(chord.quality)) return token
  const family = token.family ?? 'major'
  const triad = family === 'major' ? 'maj' : family === 'minor' ? 'min' : token.quality
  return { ...token, family, quality: token.quality ?? triad }
}

export function gradeAnswer(text, chords, key) {
  const tokens = parseAnswer(text, key.pc, chords.length === 1)
  const results = chords.map((chord, index) => {
    const token = tokens[index] && readBare(tokens[index], chord)
    const expected = {
      roman: romanLabel(chord),
      symbol: chordSymbol(chord, key),
      family: familyOf(chord.quality),
      quality: chord.quality,
      exact: false,
    }

    if (!token || token.root === null) {
      return { ...expected, typed: token ? token.token : null, status: 'missing', points: 0 }
    }
    if (token.root !== chord.root) {
      return { ...expected, typed: token.token, status: 'wrong', points: 0 }
    }
    if (token.family === null) {
      return { ...expected, typed: token.token, status: 'rootOnly', points: 1 }
    }
    // A sus chord is still a dominant in function, so naming it as one gets
    // the function right and only misses the colour. Not the other way
    // round: a dominant's third is there to be heard, and calling it sus
    // means not hearing it.
    if (expected.family === 'sus' && token.family === 'dominant') {
      return { ...expected, typed: token.token, status: 'correct', points: 2, exact: false }
    }
    if (token.family !== expected.family) {
      return { ...expected, typed: token.token, status: 'quality', points: 1 }
    }
    const exact = token.quality === chord.quality
    return { ...expected, typed: token.token, status: 'correct', points: exact ? 3 : 2, exact }
  })

  const earned = results.reduce((sum, result) => sum + result.points, 0)
  return {
    results,
    extraChords: Math.max(0, tokens.length - chords.length),
    bonus: results.filter((result) => result.exact).length,
    points: earned,
    possible: chords.length * POINTS_PER_CHORD,
    score: Math.round((earned / (chords.length * POINTS_PER_CHORD)) * 100),
    perfect: results.every((result) => result.status === 'correct') && tokens.length === chords.length,
  }
}

// ----------------------------------------------------------- recognition ---

// Playing the answer rather than typing it means going the other way: from a
// handful of notes to the name of the chord they make. Every quality the
// trainer can ask for is tried against every root, and the reading that
// explains the notes with the least left over wins — which keeps a recognised
// chord inside the set the grader can read back.
//
// The costs are the whole of the musical judgement. A note played that the
// chord does not contain counts heavily against it, because a wrong note is
// strong evidence. A note the chord contains that was not played counts by how
// much that note defines the chord: fifths go missing from voicings all the
// time and nobody notices, thirds and sevenths do not, and a root is left out
// on purpose often enough to be worth only a little.
const MISSING_COST = {
  0: 2,
  3: 3,
  4: 3,
  5: 3,
  6: 3,
  7: 0.4,
  8: 3,
  9: 2.5,
  10: 2.5,
  11: 2.5,
  // Colour above the octave. A ninth or a thirteenth that is not there means
  // a plainer chord was played; an altered one that is not there means a
  // different chord was.
  13: 2.5,
  14: 1.2,
  17: 1.2,
  18: 2.5,
  20: 2.5,
  21: 1.2,
}
const EXTRA_NOTE_COST = 3.5
const COLOUR_COST = 1.2
// A chord standing on its own root is the ordinary case, and it is what breaks
// the tie between the four equally good readings of a diminished seventh.
const ROOT_IN_BASS_BONUS = 1.5

// The letter name a played chord is given is spelled to suit the key on the
// chart, so a flat key answers in flats. Both spellings are graded whatever
// happens; this only decides which one is put in front of you.
export function chordSymbolFor(rootPc, quality, key) {
  return `${noteName(rootPc, key.accidental)}${SYMBOL_SUFFIX[quality] ?? ''}`
}

export function recogniseChord(midiNotes, key) {
  const notes = [...new Set(midiNotes)].sort((a, b) => a - b)
  // Two notes is an interval, not a chord, and guessing at one would put an
  // answer in the box that nobody meant.
  if (notes.length < 3) return null

  const pitchClass = (note) => (((note % 12) + 12) % 12)
  const played = new Set(notes.map(pitchClass))
  const bassPc = pitchClass(notes[0])

  const candidates = []
  for (let root = 0; root < 12; root += 1) {
    Object.entries(CHORD_INTERVALS).forEach(([quality, intervals]) => {
      const template = new Map()
      intervals.forEach((interval) => {
        const pc = (root + interval) % 12
        // Where two intervals land on the same note, the one that defines the
        // chord more is the one it would be worse to miss.
        const weight = MISSING_COST[interval] ?? COLOUR_COST
        template.set(pc, Math.max(template.get(pc) ?? 0, weight))
      })

      let cost = 0
      template.forEach((weight, pc) => {
        if (!played.has(pc)) cost += weight
      })
      played.forEach((pc) => {
        if (!template.has(pc)) cost += EXTRA_NOTE_COST
      })
      const rootInBass = root === bassPc
      if (rootInBass) cost -= ROOT_IN_BASS_BONUS
      candidates.push({ root, quality, cost, size: template.size, rootInBass })
    })
  }

  // Cheapest first, and where two readings explain the notes equally well the
  // simpler chord is the one to offer.
  candidates.sort((a, b) => a.cost - b.cost || a.size - b.size)
  const winner = candidates[0]
  const named = (item) => ({ ...item, symbol: chordSymbolFor(item.root, item.quality, key) })

  // Every note accounted for and none left over: there is nothing to choose
  // between, so nothing is offered. Anything less — a rootless voicing, a
  // chord with a note missing — is genuinely ambiguous and says so.
  const spare = winner.cost + (winner.rootInBass ? ROOT_IN_BASS_BONUS : 0)
  if (spare === 0) return { ...named(winner), options: [], notes }

  const options = []
  const seen = new Set()
  candidates.slice(0, 12).forEach((item) => {
    if (item.cost > winner.cost + 4) return
    const entry = named(item)
    if (seen.has(entry.symbol)) return
    seen.add(entry.symbol)
    if (options.length < 3) options.push(entry)
  })
  return { ...options[0], options, notes }
}

// A note under the fingers, printed the way the key on the chart spells it.
export function midiNoteLabel(midi, accidental) {
  return `${noteName(midi, accidental)}${Math.floor(midi / 12) - 1}`
}
