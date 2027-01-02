import { createNet, trainEpoch, makeData } from '@/simulations/mlp/mlp'
import { paintField, paintPoints } from '@/modules/mlp/paint'
import type { FigureFactory } from './types'

/* 둥근 경계가 생겨나는 과정 */
export const mlpFigure: FigureFactory = () => {
  const data = makeData('circle')
  let seed = 1
  let net = createNet(1, 6, seed)
  let epoch = 0
  const side = 200
  const buffer = document.createElement('canvas')
  buffer.width = buffer.height = side
  return {
    interval: 110,
    warmup: 0,
    tick() {
      if (++epoch > 110) { net = createNet(1, 6, ++seed); epoch = 0 }
      if (epoch < 70) trainEpoch(net, data, 0.1)
    },
    draw(g, w, h) {
      const b = buffer.getContext('2d')!
      paintField(b, net, side, 24)
      paintPoints(b, data, side, 3.5)
      const m = Math.min(w, h)
      g.drawImage(buffer, (w - m) / 2, (h - m) / 2, m, m)
    },
  }
}
