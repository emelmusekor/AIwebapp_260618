import { useParams, Link } from 'react-router-dom'
import { getModule, getAdjacentModules } from '@/content/module-metadata'
import { PathfindingModule } from '@/modules/pathfinding/PathfindingModule'
import { LinearRegressionModule } from '@/modules/linear-regression/LinearRegressionModule'
import { KMeansModule } from '@/modules/kmeans/KMeansModule'
import { SupervisedBoundaryModule } from '@/modules/supervised-boundary/SupervisedBoundaryModule'
import { PerceptronModule } from '@/modules/perceptron/PerceptronModule'
import { TokenAttentionModule } from '@/modules/token-attention/TokenAttentionModule'
import { GridworldModule } from '@/modules/gridworld/GridworldModule'
import { DigitModule } from '@/modules/digit/DigitModule'
import { MlpModule } from '@/modules/mlp/MlpModule'
import { FilterModule } from '@/modules/filter/FilterModule'
import { TicTacToeModule } from '@/modules/tictactoe/TicTacToeModule'
import styles from './ModulePage.module.css'

const MODULE_COMPONENTS: Record<string, React.ComponentType> = {
  'digit-recognition': DigitModule,
  'small-network': MlpModule,
  'image-filter': FilterModule,
  pathfinding: PathfindingModule,
  'tic-tac-toe': TicTacToeModule,
  'linear-regression': LinearRegressionModule,
  kmeans: KMeansModule,
  'supervised-boundary': SupervisedBoundaryModule,
  'perceptron': PerceptronModule,
  'token-attention': TokenAttentionModule,
  gridworld: GridworldModule,
}

const DOMAIN_LABEL: Record<string, string> = {
  'traditional-ai': '전통적 AI',
  ml: '머신러닝',
  neural: '신경망',
  llm: 'LLM',
  rl: '강화학습',
}

export function ModulePage() {
  const { moduleId } = useParams<{ moduleId: string }>()
  const meta = moduleId ? getModule(moduleId) : undefined
  const Component = moduleId ? MODULE_COMPONENTS[moduleId] : undefined
  const { prev, next } = moduleId ? getAdjacentModules(moduleId) : {}

  if (!meta || !Component) {
    return (
      <div className={styles.notFound}>
        <h2>실험을 찾을 수 없어요</h2>
        <Link to="/">모든 실험 보기</Link>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <header className={styles.moduleHeader}>
        <h1 className={styles.moduleTitle}>{meta.title}</h1>
        <p className={styles.coreQuestion}>{meta.coreQuestion}</p>
        <p className={styles.moduleMeta}>
          {DOMAIN_LABEL[meta.domain] ?? meta.domain}, {({ elementary: '초등', middle: '중등', high: '고등·대학', adult: '성인' })[meta.targetLevel]}
        </p>
      </header>

      <Component key={moduleId} />

      {/* 이전/다음 모듈 내비게이션 */}
      <nav className={styles.moduleNav}>
        {prev ? (
          <Link to={`/module/${prev.id}`} className={styles.navLink}>
            <span className={styles.navDirection}>이전 실험</span>
            <span className={styles.navTitle}>{prev.title}</span>
          </Link>
        ) : <div />}
        <Link to="/" className={styles.navHome}>모든 실험</Link>
        {next ? (
          <Link to={`/module/${next.id}`} className={`${styles.navLink} ${styles.navNext}`}>
            <span className={styles.navDirection}>다음 실험</span>
            <span className={styles.navTitle}>{next.title}</span>
          </Link>
        ) : <div />}
      </nav>
    </div>
  )
}
