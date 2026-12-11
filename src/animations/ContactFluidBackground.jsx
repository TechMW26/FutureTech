import { useEffect, useRef } from 'react'
import { mountFluidRipple } from './fluidRipple.js'

export default function ContactFluidBackground() {
  const host = useRef(null)

  useEffect(() => mountFluidRipple(host.current), [])

  return <div className="contact-stage__fluid" ref={host} aria-hidden="true" />
}
