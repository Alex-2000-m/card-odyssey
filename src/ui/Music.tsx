import { useEffect, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'

// Five original six-note motifs. Schedule only one note at a time and suspend in background tabs.
const motifs = [
  [57, 60, 64, 65, 64, 58],
  [60, 64, 67, 71, 69, 64],
  [66, 73, 78, 76, 71, 68],
  [50, 57, 53, 60, 55, 51],
  [59, 66, 70, 64, 73, 62],
]
export function Music({ region }: { region: number }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const ctx = new AudioContext()
    let step = 0
    const sound = () => {
      if (document.hidden || ctx.state !== 'running') return
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain(),
        start = ctx.currentTime
      oscillator.type = region === 3 ? 'triangle' : 'sine'
      oscillator.frequency.value =
        440 * 2 ** ((motifs[region][step++ % 6] - 69) / 12)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.045, start + 0.035)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75)
      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(start + 0.8)
      oscillator.onended = () => {
        oscillator.disconnect()
        gain.disconnect()
      }
    }
    const timer = window.setInterval(sound, [740, 860, 1050, 570, 920][region])
    void ctx.resume().then(sound, () => setPlaying(false))
    return () => {
      window.clearInterval(timer)
      void ctx.close()
    }
  }, [playing, region])
  return (
    <button
      className="icon-btn"
      aria-label={playing ? '关闭地区配乐' : '开启地区配乐'}
      aria-pressed={playing}
      onClick={() => setPlaying((v) => !v)}
    >
      {playing ? <Volume2 /> : <VolumeX />}
    </button>
  )
}
