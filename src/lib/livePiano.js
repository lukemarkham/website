// The piano a MIDI keyboard plays on the practice tools: a voice for each key
// that's down, held on by the sustain pedal. The sampled piano once it has
// loaded, the synth piano until then.
import { createEngine, playLiveNote } from './chordSynth'
import { createPianoSampler } from './pianoSampler'

// `isSoundOn` is asked at each note, so sound can be switched off for a
// keyboard that makes its own.
export function createLivePiano({ isSoundOn }) {
  let engine = null
  let piano = null
  const voices = new Map()
  // Keys let go of while the pedal is down keep sounding until it comes up.
  let pedalDown = false
  const sustained = new Set()

  function release(note) {
    voices.get(note)?.release()
    voices.delete(note)
  }

  return {
    // Has to come from a click: that's what lets the audio clock run.
    async start() {
      engine ??= createEngine()
      await engine.ensure()
      if (!piano) {
        piano = createPianoSampler(engine.ctx, engine.monitorBus())
        piano.load()
      }
    },

    // The audio context while it's running, else null.
    get runningContext() {
      return engine?.ctx.state === 'running' ? engine.ctx : null
    },

    note({ note, on, velocity }) {
      if (!on) {
        if (pedalDown && voices.has(note)) sustained.add(note)
        else release(note)
        return
      }
      release(note)
      sustained.delete(note)
      if (!isSoundOn() || engine?.ctx.state !== 'running') return
      voices.set(note, piano?.play(note, velocity) ?? playLiveNote(engine, note, velocity))
    },

    sustain(down) {
      pedalDown = down
      if (down) return
      sustained.forEach(release)
      sustained.clear()
    },

    close() {
      engine?.close()
      engine = null
      piano = null
    },
  }
}
