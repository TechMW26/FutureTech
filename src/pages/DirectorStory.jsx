import { useLayoutEffect, useRef } from 'react'
import template from '../../Futuretech Website- Sections and Animations/directorcontent.html?raw'
import { mountDirectorStory } from '../animations/directorStory.js'

const styles = template.match(/<style>([\s\S]*?)<\/style>/)[1]
const [story] = template.match(/<section id="mw-story"[\s\S]*?<\/section>/)
const fontStylesheet = template.match(/<link href="([^"]+)" rel="stylesheet">/)[1]

const scopedStyles = styles
  .replace(/(^|\n)\*\s*\{/, '$1#mw-story, #mw-story * {')
  .replace(/html,\s*body\s*\{/, '#mw-story { text-rendering: auto;')
const storyMarkup = { __html: story.replace('href="/products"', 'href="/work"') }

export default function DirectorStory() {
  const host = useRef(null)

  useLayoutEffect(() => mountDirectorStory(host.current.querySelector('#mw-story')), [])

  return (
    <>
      <link rel="stylesheet" href={fontStylesheet} />
      <style>{scopedStyles}</style>
      <div ref={host} dangerouslySetInnerHTML={storyMarkup} />
    </>
  )
}
