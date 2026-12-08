export const WORKS_SCROLL_SCREENS = 12
export const WORKS_HANDOFF_SCREENS = .48
export const INTELLIGENCE_START_SCREEN = WORKS_SCROLL_SCREENS + WORKS_HANDOFF_SCREENS

const INTELLIGENCE_SCROLL_RATE = .1
const OPENING_SCROLL = .45
const OPENING_DELAY = OPENING_SCROLL / 2
const BADGE_DELAY = .07
const BADGE_GROWTH_START = .49
const BADGE_GROWTH_END = .565
const BADGE_SCROLL_END = BADGE_GROWTH_END + BADGE_DELAY
const BADGE_GROWTH_RATE = (BADGE_GROWTH_END - BADGE_GROWTH_START) / (BADGE_SCROLL_END - BADGE_GROWTH_START)
const APPLICATION_COUNT = 5
const APPLICATION_SCROLL_START = .622
const APPLICATION_SCROLL_END = .842
const APPLICATION_TRAVEL = APPLICATION_COUNT - .1
const APPLICATION_SCROLL_STEP = (APPLICATION_SCROLL_END - APPLICATION_SCROLL_START) / APPLICATION_TRAVEL
const READING_SCROLL_SPEED = .5
const READING_START_SCREEN = screensAtProgress(.17)
const READING_SCROLL_SCREENS = (screensAtProgress(.87) - READING_START_SCREEN) / READING_SCROLL_SPEED
const READING_HOLD_SCREENS = .35
const READING_HOLD_STARTS = [
  .31,
  .45,
  ...Array.from({ length: APPLICATION_COUNT }, (_, index) => applicationReadingProgress(index)),
].map(progress => READING_START_SCREEN + (screensAtProgress(progress) - READING_START_SCREEN) / READING_SCROLL_SPEED)
const INTELLIGENCE_SCROLL_SCREENS = 12.95
  + READING_SCROLL_SCREENS * (1 - READING_SCROLL_SPEED)
  + READING_HOLD_STARTS.length * READING_HOLD_SCREENS

export const TOTAL_SCROLL_SCREENS = INTELLIGENCE_START_SCREEN + INTELLIGENCE_SCROLL_SCREENS + 1

function screensAtProgress(progress) {
  const sequence = progress <= BADGE_GROWTH_START ? progress : progress <= BADGE_GROWTH_END
    ? BADGE_GROWTH_START + (progress - BADGE_GROWTH_START) / BADGE_GROWTH_RATE
    : progress + BADGE_DELAY
  const scroll = sequence <= OPENING_DELAY ? sequence * 2 : sequence + OPENING_DELAY
  return scroll / INTELLIGENCE_SCROLL_RATE
}

export function applicationReadingProgress(index) {
  return APPLICATION_SCROLL_START + index * APPLICATION_SCROLL_STEP
}

export function applicationTravel(progress) {
  return Math.max(0, Math.min(APPLICATION_TRAVEL, (progress - APPLICATION_SCROLL_START) / APPLICATION_SCROLL_STEP))
}

export function intelligenceProgress(position, viewportHeight) {
  let screens = Math.max(0, Math.min(INTELLIGENCE_SCROLL_SCREENS, position / viewportHeight - INTELLIGENCE_START_SCREEN))
  // Hold the fully revealed text on screen briefly as native scrolling continues.
  for (const holdStart of READING_HOLD_STARTS) {
    screens -= Math.min(READING_HOLD_SCREENS, Math.max(0, screens - holdStart))
  }
  const readingScreens = Math.max(0, Math.min(READING_SCROLL_SCREENS, screens - READING_START_SCREEN))
  screens -= readingScreens * (1 - READING_SCROLL_SPEED)
  const scroll = screens * INTELLIGENCE_SCROLL_RATE
  // Give the opening rotation and zoom twice the scroll distance.
  const sequence = scroll <= OPENING_SCROLL ? scroll / 2 : scroll - OPENING_DELAY
  return sequence <= BADGE_GROWTH_START ? sequence : sequence <= BADGE_SCROLL_END
    ? BADGE_GROWTH_START + (sequence - BADGE_GROWTH_START) * BADGE_GROWTH_RATE
    : sequence - BADGE_DELAY
}

export function worksHandoff(position, viewportHeight) {
  const progress = Math.max(0, Math.min(1, (position / viewportHeight - WORKS_SCROLL_SCREENS) / WORKS_HANDOFF_SCREENS))
  return progress * progress * (3 - 2 * progress)
}
