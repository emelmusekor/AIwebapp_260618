import { Link } from 'react-router-dom'
import { getModule } from '@/content/module-metadata'
import { LiveFigure } from '@/components/LiveFigure/LiveFigure'
import { HOME_TILES } from '@/figures/home-tiles'
import styles from './Home.module.css'

export function Home() {
  return (
    <ul className={styles.grid}>
      {HOME_TILES.map(({ id, figure, size }) => {
        const m = getModule(id)!
        return (
          <li key={id} className={size ? styles[size] : undefined}>
            <Link to={`/module/${id}`} className={styles.tile}>
              <span className={styles.stage}>
                <LiveFigure factory={figure} className={styles.canvas} />
              </span>
              <span className={styles.caption}>
                <strong>{m.title}</strong>
                <span>{m.coreQuestion}</span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
