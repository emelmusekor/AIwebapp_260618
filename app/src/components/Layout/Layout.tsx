import { useEffect } from 'react'
import { Outlet, Link, useLocation } from 'react-router-dom'
import styles from './Layout.module.css'

export function Layout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          {isHome
            ? <h1 className={styles.logo}>AI 학습 실험실</h1>
            : <Link to="/" className={styles.logo}>AI 학습 실험실</Link>}
          {!isHome && <Link to="/" className={styles.backLink}>모든 실험 보기</Link>}
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
