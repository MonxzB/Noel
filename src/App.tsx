import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import Controls from './components/Controls'
import Gate from './components/Gate'
import Sky from './components/background/Sky'
import SnowCanvas from './components/background/SnowCanvas'
import SparkleLayer from './components/background/SparkleLayer'
import Finale from './components/sections/Finale'
import Hero from './components/sections/Hero'
import InteractiveTree from './components/sections/InteractiveTree'
import NftCard from './components/sections/NftCard'
import Timeline from './components/sections/Timeline'
import WishSky from './components/sections/WishSky'
import { content } from './content'
import { AppProvider, useApp } from './context/AppContext'
import { startPointer } from './lib/pointer'
import { destroyLenis, initLenis, lockScroll } from './lib/scroll'
import { load, maybeReset, save } from './lib/storage'

maybeReset()

function AppContent() {
  const { entered, reduceMotion } = useApp()
  const totalWishes = Math.min(content.wishes.length, 8)
  const [opened, setOpened] = useState<number[]>(() => {
    const saved = load<number[]>('openedWishes', [])
    return Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n) && n >= 0 && n < totalWishes) : []
  })
  const [claimed, setClaimed] = useState<boolean>(() => load<boolean>('nftClaimed', false))

  const allOpened = opened.length >= totalWishes

  useEffect(() => {
    startPointer()
  }, [])

  // Smooth scroll with Lenis (disabled under reduce-motion)
  useEffect(() => {
    if (reduceMotion) {
      destroyLenis()
      return
    }
    initLenis()
    return () => destroyLenis()
  }, [reduceMotion])

  // Prevent background scrolling while on the opening Gate
  useEffect(() => {
    lockScroll(!entered)
    return () => lockScroll(false)
  }, [entered])

  const handleOpenWish = (i: number) => {
    setOpened((prev) => {
      if (prev.includes(i)) return prev
      const next = [...prev, i]
      save('openedWishes', next)
      return next
    })
  }

  const handleClaimNft = () => {
    setClaimed(true)
    save('nftClaimed', true)
  }

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <div className="relative min-h-[100dvh] w-full overflow-x-clip">
        <Sky />
        <SnowCanvas />
        <SparkleLayer />

        <AnimatePresence>{!entered && <Gate />}</AnimatePresence>

        {entered && <Controls />}

        <main className="relative z-10 w-full" aria-hidden={!entered}>
          <Hero />
          <InteractiveTree opened={opened} onOpen={handleOpenWish} allOpened={allOpened} />

          <AnimatePresence>
            {allOpened ? (
              <motion.div
                key="unlocked-sections"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              >
                <Timeline />
                <NftCard claimed={claimed} onClaim={handleClaimNft} />
                <WishSky />
                <Finale />
              </motion.div>
            ) : (
              <footer
                key="locked-footer"
                className="relative z-10 pb-16 pt-6 text-center text-xs text-white/45 sm:text-sm"
              >
                <p>
                  {content.footer}{' '}
                  <span className="font-display font-medium text-white/75">{content.senderName}</span>
                </p>
              </footer>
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
