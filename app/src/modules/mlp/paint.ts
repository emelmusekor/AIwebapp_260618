import { forward, output, type Net, type Sample } from '@/simulations/mlp/mlp'

const BLUE = [35, 73, 201]
const ORANGE = [217, 79, 32]

/** -1(파랑)..1(주황) 값을 옅은 색으로 */
function tint(v: number, strength: number): [number, number, number] {
  const base = v > 0 ? ORANGE : BLUE
  const a = Math.min(1, Math.abs(v)) * strength
  return [0, 1, 2].map((i) => Math.round(255 + (base[i] - 255) * a)) as [number, number, number]
}

export function paintField(g: CanvasRenderingContext2D, net: Net, size: number, res = 40) {
  const cell = size / res
  for (let i = 0; i < res; i++) {
    for (let j = 0; j < res; j++) {
      const p = output(net, ((i + 0.5) / res) * 2 - 1, ((j + 0.5) / res) * 2 - 1)
      g.fillStyle = `rgb(${tint(p * 2 - 1, 0.55).join(',')})`
      g.fillRect(Math.floor(i * cell), Math.floor(j * cell), Math.ceil(cell), Math.ceil(cell))
    }
  }
}

export function paintPoints(g: CanvasRenderingContext2D, data: Sample[], size: number, r: number) {
  for (const p of data) {
    g.beginPath()
    g.arc(((p.x + 1) / 2) * size, ((p.y + 1) / 2) * size, r, 0, Math.PI * 2)
    g.fillStyle = p.label ? '#d94f20' : '#2349c9'
    g.fill()
    g.lineWidth = r / 3
    g.strokeStyle = '#fff'
    g.stroke()
  }
}

export function paintNeuron(canvas: HTMLCanvasElement, net: Net, layer: number, j: number) {
  const g = canvas.getContext('2d')
  if (!g || layer >= net.w.length - 1 || j >= net.sizes[layer + 1]) return
  const img = g.createImageData(20, 20)
  for (let y = 0; y < 20; y++) {
    for (let x = 0; x < 20; x++) {
      const v = forward(net, ((x + 0.5) / 20) * 2 - 1, ((y + 0.5) / 20) * 2 - 1)[layer + 1][j]
      img.data.set([...tint(v, 0.9), 255], (y * 20 + x) * 4)
    }
  }
  g.putImageData(img, 0, 0)
}
