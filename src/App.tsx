import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import CalculatorIntro from './components/CalculatorIntro'
import Controls from './components/Controls'
import Gate from './components/Gate'
import { TwoLayerSnowCanvas } from './components/background/Background'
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
  // Flow: intro -> gate (Connect Heart, unlocks audio) -> Scene 1 -> Scene 2 -> Scene 3 -> Finale
  const [introState, setIntroState] = useState<'active' | 'exiting' | 'done'>('active')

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

  const handleIntroStartExit = useCallback(() => {
    setIntroState((s) => (s === 'done' ? 'done' : 'exiting'))
  }, [])

  const handleIntroComplete = useCallback(() => {
    setIntroState('done')
  }, [])

  const goTo = (next: SceneId) => {
    window.scrollTo(0, 0)
    setScene(next)
  }

  const transition = reduceMotion
    ? { duration: 0.18 }
    : { duration: 0.6, ease: [0.4, 0, 0.2, 1] as const }

  const showGate = !entered && introState !== 'active'

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-skyDarkTop">
        <SparkleLayer />

        {/* Persistent Gate behind Intro during crossfade (uses shared seamless snow canvas!) */}
        <AnimatePresence>
          {showGate && <Gate key="gate" showSnow={false} />}
        </AnimatePresence>

        {/* Glass & Ice Auto-Typing Calculator Intro */}
        {!entered && introState !== 'done' && (
          <CalculatorIntro
            onStartExit={handleIntroStartExit}
            onComplete={handleIntroComplete}
          />
        )}

        {/* Single persistent 2-layer falling snow canvas spanning Intro -> Gate with ZERO reset */}
        {!entered && (
          <div className="pointer-events-none fixed inset-0 z-[86]" aria-hidden="true">
            <TwoLayerSnowCanvas reduceMotion={reduceMotion} />
          </div>
        )}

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
