let audio: AudioContext | undefined

/** Safari solo deja sonar tras un toque: se llama al pulsar "Scan client" o "Add visit". */
export function unlockSound() {
  audio ??= new AudioContext()
  if (audio.state !== 'running') void audio.resume()
}

function note(context: AudioContext, frequency: number, start: number, length: number) {
  const gain = context.createGain()
  gain.connect(context.destination)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(0.28, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  // Un armónico suave encima del tono le da timbre de campanita.
  for (const [ratio, level] of [
    [1, 1],
    [3, 0.18],
  ]) {
    const oscillator = context.createOscillator()
    const mix = context.createGain()
    oscillator.frequency.value = frequency * ratio
    mix.gain.value = level
    oscillator.connect(mix).connect(gain)
    oscillator.start(start)
    oscillator.stop(start + length)
  }
}

export function celebrate() {
  // iPhone no permite vibrar desde la web; en Android sí.
  navigator.vibrate?.([60, 40, 120])
  if (!audio) return
  const now = audio.currentTime
  note(audio, 783.99, now, 0.25)
  note(audio, 1046.5, now + 0.11, 0.25)
  note(audio, 1318.51, now + 0.22, 0.6)
}
