import { Component, lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { useApp } from '../../context/AppContext'
import { useInView, usePageVisible } from '../../hooks/useMisc'
import Tree2D from './Tree2D'

const Tree3D = lazy(() => import('./Tree3D'))

class Boundary extends Component<{ fallback: ReactNode; onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** Hero tree: WebGL point-cloud when possible, Canvas 2D otherwise. */
export default function TreeHero() {
  const { tier, setTier, reduceMotion, entered } = useApp()
  const wrap = useRef<HTMLDivElement>(null)
  const inView = useInView(wrap, '50px')
  const visible = usePageVisible()
  const [failed, setFailed] = useState(false)
  const use3D = !failed && (tier === 'high' || tier === 'mid')
  const fallback = <Tree2D />
  const onFail = () => {
    setFailed(true)
    setTier('low')
  }

  return (
    <div ref={wrap} className="absolute inset-0">
      {use3D ? (
        <Boundary fallback={fallback} onError={onFail}>
          <Suspense
            fallback={
              <div
                className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(45,212,167,0.35), transparent 70%)' }}
              />
            }
          >
            <Tree3D
              active={entered && inView && visible}
              bloom={tier === 'high'}
              count={tier === 'high' ? 7000 : 4200}
              reduce={reduceMotion}
              onFallback={onFail}
            />
          </Suspense>
        </Boundary>
      ) : (
        fallback
      )}
    </div>
  )
}
