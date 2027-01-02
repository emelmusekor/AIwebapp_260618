import { preprocess, type Stroke, type Pt } from '@/simulations/digit/preprocess'
import { loadModel, predict, type DigitModel } from '@/simulations/digit/network'
import { DIGIT_SAMPLES } from '@/simulations/digit/samples'
import { BLUE, INK, type FigureFactory } from './types'

/* 숫자를 써 나가면 확률 막대가 따라 움직인다 */
export const digitFigure: FigureFactory = () => {
  const order = [3, 7, 2, 8, 5, 4]
  let model: DigitModel | null = null
  loadModel().then((m) => { model = m }, () => {})
  let n = 0
  let at = 0
  let probs: number[] = Array(10).fill(0.1)
  // 긴 직선도 조금씩 그려지도록 점 사이를 나눠 둔다
  const dense = DIGIT_SAMPLES.map((styles) => styles.map((strokes) => strokes.map((s) =>
    s.slice(1).flatMap((p, i) => {
      const q = s[i]
      const steps = Math.max(1, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 5))
      return Array.from({ length: steps }, (_, k): Pt => [q[0] + ((p[0] - q[0]) * (k + 1)) / steps, q[1] + ((p[1] - q[1]) * (k + 1)) / steps])
    }),
  )))
  const strokesNow = () => {
    let left = at
    const out: Stroke[] = []
    for (const s of dense[order[n]][0]) {
      if (left <= 0) break
      out.push(s.slice(0, left))
      left -= s.length
    }
    return out
  }
  const length = () => dense[order[n]][0].reduce((s, st) => s + st.length, 0)
  return {
    interval: 80,
    warmup: 18,
    tick() {
      at += 2
      if (at > length() + 40) { at = 2; n = (n + 1) % order.length }
    },
    draw(g, w, h) {
      const side = Math.min(h, w * 0.55)
      const top = (h - side) / 2
      g.fillStyle = '#edf0f4'
      g.fillRect(0, top, side, side)
      const strokes = strokesNow()
      g.strokeStyle = INK
      g.lineWidth = side * 0.08
      g.lineCap = 'round'
      g.lineJoin = 'round'
      for (const s of strokes) {
        g.beginPath()
        s.forEach(([x, y]) => g.lineTo((x / 100) * side, top + (y / 100) * side))
        g.stroke()
      }
      const x = preprocess(strokes)
      if (model && x) {
        const next = predict(model, x).probs
        probs = probs.map((p, i) => p + (next[i] - p) * 0.5)
      }
      const left = side + 14
      const row = side / 10
      const best = probs.indexOf(Math.max(...probs))
      g.font = `700 ${Math.max(10, Math.min(18, row * 0.75))}px sans-serif`
      g.textBaseline = 'middle'
      probs.forEach((p, d) => {
        const y = top + d * row
        g.fillStyle = d === best ? BLUE : '#8b97ad'
        g.fillText(String(d), left, y + row / 2 + 1)
        g.fillRect(left + 18, y + row * 0.18, Math.max(2, p * (w - left - 20)), row * 0.64)
      })
    },
  }
}
