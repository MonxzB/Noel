import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import Controls from './components/Controls'
import Gate from './components/Gate'
import SparkleLayer from './components/background/SparkleLayer'
import Scene1Tree from './components/scenes/Scene1Tree'
import Scene2Polaroid from './components/scenes/Scene2Polaroid'
import Scene3Galaxy from './components/scenes/Scene3Galaxy'
import { AppProvider, useApp } from './context/AppContext'
import { startPointer } from './lib/pointer'
import { destroyLenis, initLenis, lockScroll } from './lib/scroll'
import { maybeReset } from './lib/storage'

maybeReset()

export type SceneId = 1 | 2 | 3

function AppContent() {
  const { entered, reduceMotion } = useApp()
  const [scene, setScene] = useState<SceneId>(1)

  useEffect(() => {
    startPointer()
  }, [])

  // Only Scene 2 (Polaroid Wall) uses vertical scrolling + Lenis
  useEffect(() => {
    const scrollable = entered && scene === 2
    lockScroll(!scrollable)
    if (scrollable && !reduceMotion) {
      window.scrollTo(0, 0)
      initLenis()
      return () => destroyLenis()
    }
    destroyLenis()
    return () => lockScroll(false)
  }, [entered, scene, reduceMotion])

  const goTo = (next: SceneId) => {
    window.scrollTo(0, 0)
    setScene(next)
  }

  const transition = reduceMotion
    ? { duration: 0.18 }
    : { duration: 0.6, ease: [0.4, 0, 0.2, 1] as const }

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-skyDarkTop">
        <SparkleLayer />

        <AnimatePresence>{!entered && <Gate />}</AnimatePresence>

        {entered && <Controls />}

        <main className="relative z-10 min-h-[100dvh] w-full" aria-hidden={!entered}>
          <AnimatePresence mode="wait">
            {scene === 1 && (
              <motion.div
                key="scene-1"
                initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.03 }}
                transition={transition}
                className="w-full"
              >
                <Scene1Tree active={entered} onNext={() => goTo(2)} />
              </motion.div>
            )}
            {scene === 2 && (
              <motion.div
                key="scene-2"
                initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.03 }}
                transition={transition}
                className="w-full"
              >
                <Scene2Polaroid onNext={() => goTo(3)} />
              </motion.div>
            )}
            {scene === 3 && (
              <motion.div
                key="scene-3"
                initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.03 }}
                transition={transition}
                className="w-full"
              >
                <Scene3Galaxy />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </MotionConfig>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
