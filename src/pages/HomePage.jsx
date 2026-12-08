import { lazy, Suspense } from 'react'
import { SILVER_MODEL_LIGHTING_PROPS } from '../components/heroSceneLighting'
import HeroJourney from '../components/journey/HeroJourney'
import { CLOUD_OPENING_VIEWPORTS } from '../components/journey/cloudOpening'
import FuturetechSections from '../components/futuretech-sections/FuturetechSections'
import HomeJourney from '../components/HomeJourney'
import HomeMagicSearch from '../components/HomeMagicSearch'
import RouteSkeleton from '../components/RouteSkeleton'
import { heroModelPromise } from '../lib/heroModel'

const HeroScene = lazy(() => {
  // Start the cached model request alongside the lazy renderer.
  void Promise.resolve(heroModelPromise)
  return import('../components/HeroScene')
})

export default function HomePage() {
  return (
    <div className="home-page">
      <Suspense fallback={<RouteSkeleton />}>
        <HeroScene
          titleTag="h2"
          title="Engineering Tomorrow, In Real Time."
          tagline="Intelligent systems, adaptive design, and next-generation technology built to move business forward."
          playIntro
          cloudExitViewports={CLOUD_OPENING_VIEWPORTS}
          backgroundImage="/images/hero-backgrounds/hero-bg-home.webp"
          environmentMapUrl="/hdri/studio_small_03_512.hdr"
          {...SILVER_MODEL_LIGHTING_PROPS}
        />
      </Suspense>
      <HeroJourney />
      <FuturetechSections />
      <HomeJourney />
      <HomeMagicSearch />
    </div>
  )
}

