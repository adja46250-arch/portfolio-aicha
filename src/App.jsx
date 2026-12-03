import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Lenis from 'lenis'
import { AnimatePresence, motion } from 'framer-motion'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Projects from './pages/Projects'
import Gallery from './pages/Gallery'
import ProjectDetail from './pages/ProjectDetail'
import About from './pages/About'
import Services from './pages/Services'
import Universe from './pages/Universe'
import DrawingGallery from './pages/DrawingGallery'
import Admin from './pages/Admin'

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
}

let lenisInstance = null

function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 3) })
    lenisInstance = lenis
    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    })
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
      lenisInstance = null
    }
  }, [])
}

function Page({ children }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export default function App() {
  const location = useLocation()
  useSmoothScroll()

  return (
    <>
      <Header />
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          if (lenisInstance) lenisInstance.scrollTo(0, { immediate: true })
          else window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }}
      >
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Page><Home /></Page>} />
          <Route path="/projets" element={<Page><Projects /></Page>} />
          <Route path="/projets/galerie" element={<Page><Gallery /></Page>} />
          <Route path="/projets/:id" element={<Page><ProjectDetail /></Page>} />
          <Route path="/services" element={<Page><Services /></Page>} />
          <Route path="/parcours" element={<Page><About /></Page>} />
          <Route path="/univers" element={<Page><Universe /></Page>} />
          <Route path="/univers/dessins" element={<Page><DrawingGallery /></Page>} />
          <Route path="/contact" element={<Navigate to="/" replace />} />
          <Route path="/admin" element={<Page><Admin /></Page>} />
        </Routes>
      </AnimatePresence>
      <Footer />
    </>
  )
}
