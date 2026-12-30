import { useEffect, useRef } from 'react'
import Connections from './Connections'
import './styles.css'
import './beam-section.css'

export default function HeroJourney({ children, circuitRef, lenisRef }) {
  const section = useRef(null)

  useEffect(() => {
    let disposed = false
    let dispose
    import('./circuit').then(({ mountCircuit }) => {
      if (!disposed) dispose = mountCircuit(section.current, circuitRef.current, lenisRef)
    })
    return () => {
      disposed = true
      dispose?.()
    }
  }, [circuitRef, lenisRef])

  return (
    <div className="hero-journey">
      <section ref={section} id="campus" aria-label="Futuretech interactive campus">
        <div className="viewport">
          <div className="city-view">
            <canvas aria-label="Interactive isometric city. Drag to orbit or scroll to explore." />
          </div>
          <h2 className="campus-heading"><span /> <strong /></h2>
          {children}
        </div>
      </section>
      <Connections />
    </div>
  )
}
