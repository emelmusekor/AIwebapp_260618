import { SIZE, PICTURES, PRESETS, applyFilter } from '@/simulations/filter/filter'
import { paintPicture } from '@/modules/filter/paint'
import { RED, type FigureFactory } from './types'

/* 창이 지나간 자리부터 윤곽 그림이 생긴다 */
export const filterFigure: FigureFactory = () => {
  const input = PICTURES[0].make()
  const output = applyFilter(input, PRESETS[5].kernel)
  let pos = SIZE * 13
  return {
    interval: 70,
    warmup: 0,
    tick() { pos = (pos + 3) % (SIZE * SIZE + 90) },
    draw(g, w, h) {
      const side = Math.min(h, (w - 8) / 2)
      const left = (w - side * 2 - 8) / 2
      const top = (h - side) / 2
      const cell = side / SIZE
      paintPicture(g, input, side, left, top)
      const done = Math.min(pos, SIZE * SIZE)
      g.fillStyle = '#e8ecf2'
      g.fillRect(left + side + 8, top, side, side)
      for (let i = 0; i < done; i++) {
        g.fillStyle = `rgb(${output[i]},${output[i]},${output[i]})`
        g.fillRect(left + side + 8 + (i % SIZE) * cell, top + Math.floor(i / SIZE) * cell, cell + 0.5, cell + 0.5)
      }
      if (pos < SIZE * SIZE) {
        g.strokeStyle = RED
        g.lineWidth = 2
        g.strokeRect(left + ((pos % SIZE) - 1) * cell, top + (Math.floor(pos / SIZE) - 1) * cell, cell * 3, cell * 3)
      }
    },
  }
}
