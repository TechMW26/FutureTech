import { COMPANY, FOUNDING_DIRECTOR } from './company.js'

const groupNote = 'MW Futuretech is part of Mushroom World Group.'
const companyNarrative = 'MW Futuretech brings software, design and emerging technology together to build practical products.'

export const DIRECTOR_PROFILES = {
  'aviraj-sharma': {
    slug: 'aviraj-sharma',
    name: 'Aviraj Sharma',
    firstName: 'Aviraj',
    lastName: 'Sharma',
    role: FOUNDING_DIRECTOR.role,
    organization: COMPANY.name,
    image: '/directors/aviraj-sharma-profile.webp',
    heroImage: '/directors/aviraj-sharma-hero.webp',
    ghostHeadline: 'About The Founding Director',
    statementLead:
      'Founding Director of Futuretech. Product vision, research and thoughtful technical delivery.',
    statementBody:
      FOUNDING_DIRECTOR.summary,
    narrative:
      'At Futuretech, the focus stays on building systems that can adapt as the market changes: tighter feedback loops, sharper product decisions, and digital experiences that feel considered at every layer.',
  },
  'shakeel-jamadar': {
    slug: 'shakeel-jamadar',
    name: 'Shakeel Jamadar',
    firstName: 'Shakeel',
    lastName: 'Jamadar',
    role: 'Director',
    organization: 'MW Futuretech',
    image: '/directors/shakeel-jamadar-profile.webp',
    heroImage: '/directors/shakeel-jamadar-hero.webp',
    ghostHeadline: 'About The Director',
    statementLead: 'Technology should make new ideas possible.',
    statementBody: 'Shakeel Jamadar is a director at MW Futuretech, a Mushroom World Group company.',
    narrative: companyNarrative,
  },
  'sameer-sagar': {
    slug: 'sameer-sagar',
    name: 'Sameer Sagar',
    firstName: 'Sameer',
    lastName: 'Sagar',
    role: 'Director',
    organization: 'MW Futuretech',
    image: '/directors/sameer-sagar-hero.webp',
    ghostHeadline: 'About The Director',
    statementLead: groupNote,
    statementBody: 'Sameer Sagar is a director at MW Futuretech.',
    narrative: companyNarrative,
  },
  'shakti-sagar': {
    slug: 'shakti-sagar',
    name: 'Shakti Sagar',
    firstName: 'Shakti',
    lastName: 'Sagar',
    role: 'Director',
    organization: 'MW Futuretech',
    image: '/directors/shakti-sagar-hero.webp',
    ghostHeadline: 'About The Director',
    statementLead: groupNote,
    statementBody: 'Shakti Sagar is a director at MW Futuretech.',
    narrative: companyNarrative,
  },
}

export function getDirectorProfile(slug = '') {
  const key = slug.trim().toLowerCase()
  return Object.hasOwn(DIRECTOR_PROFILES, key) ? DIRECTOR_PROFILES[key] : null
}
