import type { FigureFactory } from './types'
import {
  mazeFigure, kmeansFigure, knnFigure, regressionFigure, perceptronFigure, gridworldFigure, tokenFigure,
} from './classic'
import { digitFigure } from './digit'
import { mlpFigure } from './mlp'
import { filterFigure } from './filter'

/** 첫 화면에 놓는 순서와 크기 */
export const HOME_TILES: { id: string; figure: FigureFactory; size?: 'big' | 'wide' }[] = [
  { id: 'digit-recognition', figure: digitFigure, size: 'big' },
  { id: 'small-network', figure: mlpFigure },
  { id: 'image-filter', figure: filterFigure },
  { id: 'pathfinding', figure: mazeFigure },
  { id: 'supervised-boundary', figure: knnFigure },
  { id: 'kmeans', figure: kmeansFigure },
  { id: 'perceptron', figure: perceptronFigure },
  { id: 'linear-regression', figure: regressionFigure },
  { id: 'gridworld', figure: gridworldFigure },
  { id: 'token-attention', figure: tokenFigure, size: 'wide' },
]
