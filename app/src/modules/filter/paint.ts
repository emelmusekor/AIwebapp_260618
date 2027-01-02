import { SIZE, type Picture } from '@/simulations/filter/filter'

export function paintPicture(g: CanvasRenderingContext2D, p: Picture, side: number, x = 0, y = 0) {
  const cell = side / SIZE
  for (let i = 0; i < p.length; i++) {
    g.fillStyle = `rgb(${p[i]},${p[i]},${p[i]})`
    g.fillRect(x + (i % SIZE) * cell, y + Math.floor(i / SIZE) * cell, cell + 0.5, cell + 0.5)
  }
}
