/** 화면에 그은 획을 MNIST와 같은 모양(28×28, 글자 20칸, 무게 중심이 가운데)으로 바꾼다. */

export type Pt = [number, number]
export type Stroke = Pt[]

const SIZE = 28
const BOX = 20
const PEN = 2.4 // 28칸 그림에서의 굵기

function render(strokes: Stroke[]): Float32Array {
  const out = new Float32Array(SIZE * SIZE)
  const reach = PEN / 2 + 0.5
  for (const stroke of strokes) {
    for (let k = 0; k < stroke.length; k++) {
      const [ax, ay] = stroke[k]
      const [bx, by] = stroke[Math.min(k + 1, stroke.length - 1)]
      const dx = bx - ax
      const dy = by - ay
      const len2 = dx * dx + dy * dy
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - reach))
      const x1 = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx) + reach))
      const y0 = Math.max(0, Math.floor(Math.min(ay, by) - reach))
      const y1 = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by) + reach))
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5
          const py = y + 0.5
          const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0
          const d = Math.hypot(px - ax - t * dx, py - ay - t * dy)
          const v = Math.max(0, Math.min(1, reach - d))
          if (v > out[y * SIZE + x]) out[y * SIZE + x] = v
        }
      }
    }
  }
  return out
}

export function centerOfMass(img: Float32Array): Pt {
  let sum = 0
  let sx = 0
  let sy = 0
  for (let i = 0; i < img.length; i++) {
    sum += img[i]
    sx += img[i] * ((i % SIZE) + 0.5)
    sy += img[i] * (Math.floor(i / SIZE) + 0.5)
  }
  return sum ? [sx / sum, sy / sum] : [SIZE / 2, SIZE / 2]
}

export function preprocess(strokes: Stroke[]): Float32Array | null {
  const pts = strokes.flat()
  if (!pts.length) return null
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const long = Math.max(maxX - minX, maxY - minY)
  const scale = long > 0 ? (BOX - PEN) / long : 0
  const placed = strokes.map((s) => s.map(([x, y]): Pt => [
    (x - (minX + maxX) / 2) * scale + SIZE / 2,
    (y - (minY + maxY) / 2) * scale + SIZE / 2,
  ]))
  const [cx, cy] = centerOfMass(render(placed))
  return render(placed.map((s) => s.map(([x, y]): Pt => [x + SIZE / 2 - cx, y + SIZE / 2 - cy])))
}
