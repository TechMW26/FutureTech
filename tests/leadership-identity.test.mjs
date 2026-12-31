import test from 'node:test'
import assert from 'node:assert/strict'
import { COMPANY, FOUNDING_DIRECTOR } from '../src/data/company.js'
import { DIRECTOR_PROFILES } from '../src/data/directors.js'
import { knownFaqAnswer } from '../src/data/faq.js'
import { metadata, headMarkup, ORGANIZATION_ID } from '../src/seo/metadata.js'

test('Futuretech aliases resolve to one legal organization and one canonical founding profile', () => {
  for (const path of ['/', '/about', '/director/aviraj-sharma']) {
    const meta = metadata(path)
    const graph = meta.schema['@graph']
    const organization = graph.find(item => item['@id'] === ORGANIZATION_ID)
    assert.equal(organization.name, 'Futuretech')
    assert.equal(organization.legalName, 'Mushroom World FutureTech Private Limited')
    assert.ok(organization.alternateName.includes('MW Futuretech'))
    assert.ok(organization.alternateName.includes('FutureTech'))
    const people = graph.filter(item => item['@type'] === 'Person')
    assert.equal(people.length, 1)
    assert.equal(people[0].name, FOUNDING_DIRECTOR.name)
    assert.equal(people[0].jobTitle, 'Founding Director')
    assert.equal(people[0].worksFor['@id'], ORGANIZATION_ID)
    assert.equal(people[0].url, 'https://www.mwfuturetech.com/director/aviraj-sharma')
    assert.equal(organization.founder, undefined, 'Do not imply sole statutory formation history')
    assert.match(headMarkup(meta), /og:site_name" content="Futuretech"/)
  }
  const meta = metadata('/director/aviraj-sharma')
  assert.equal(meta.title, 'Aviraj Sharma, Founding Director of Futuretech')
  assert.equal(meta.description, DIRECTOR_PROFILES['aviraj-sharma'].statementBody)
  assert.match(meta.robots, /^index,/)
  assert.equal(meta.schema['@graph'].find(item => item['@type'] === 'ProfilePage').dateModified, COMPANY.identityUpdatedAt)
  assert.match(COMPANY.identityUpdatedAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/, 'Google ProfilePage expects a datetime with timezone')
})

test('leadership questions use the confirmed local answer while other companies are not attributed to Aviraj', () => {
  for (const question of ['Who is the Founding Director of Futuretech?', 'Who founded Futuretech?', 'Who is Aviraj Sharma?', 'Who is the director of MW Futuretech?']) {
    assert.match(knownFaqAnswer(question), /Aviraj Sharma is the Founding Director of Futuretech/)
    assert.match(knownFaqAnswer(question), /\/director\/aviraj-sharma/)
  }
  assert.equal(knownFaqAnswer('Who founded Microsoft?'), null)
  assert.doesNotMatch(knownFaqAnswer('Who are all directors?'), /Aviraj Sharma is the only/)
})
