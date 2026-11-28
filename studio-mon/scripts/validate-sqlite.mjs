import console from 'node:console'
import {DatabaseSync} from 'node:sqlite'
import process from 'node:process'
import {URL} from 'node:url'
import {createClient} from '@sanity/client'

const args = process.argv.slice(2)
const sqliteIndex = args.indexOf('--sqlite')
const sourcePath = sqliteIndex < 0 ? undefined : args[sqliteIndex + 1]
if (!sourcePath) throw new Error('Provide the source file with --sqlite <path>.')

const db = new DatabaseSync(sourcePath, {readOnly: true})
const sourceRow = db.prepare('SELECT json FROM artziii_state WHERE id = 1').get()
if (!sourceRow) {
  db.close()
  throw new Error('The SQLite snapshot does not contain artziii_state row 1.')
}

let state
try {
  state = JSON.parse(sourceRow.json)
} catch (error) {
  db.close()
  throw new Error(`Could not parse artziii_state JSON: ${error.message}`, {cause: error})
}
db.close()

if (!Array.isArray(state?.projects)) throw new Error('The SQLite snapshot must contain a projects array.')
const sourceIds = state.projects.map((project) => project?.id)
if (sourceIds.some((id) => !id) || new Set(sourceIds).size !== sourceIds.length) {
  throw new Error('Project source IDs must be present and unique.')
}

const client = createClient({
  projectId: process.env.SANITY_PROJECT_ID || '1modjogp',
  dataset: process.env.SANITY_DATASET || 'production',
  apiVersion: process.env.SANITY_API_VERSION || '2026-11-28',
  useCdn: false,
  perspective: 'published',
})

const documents = await client.fetch(
  '*[_id == "portfolio" || (_type == "project" && (_id in $sourceIds || legacyId in $sourceIds))]',
  {sourceIds},
)
const settings = documents.filter((document) => document._id === 'portfolio' && document._type === 'portfolio')
const projects = documents.filter((document) => document._type === 'project')
const importedIds = new Set(projects.map((project) => project.legacyId || project._id))
const missingProjects = sourceIds.filter((sourceId) => !importedIds.has(sourceId))
const settingsDocument = settings[0]
const assetFields = new Set(['logo', 'image', 'model', 'cvFile'])
const optionalUrlFields = new Set(['spotify', 'spotifyProfile'])
const missingSettingsFields = []
const mismatchedSettingsFields = []
const sourceSettings = Object.fromEntries(Object.entries(state).filter(([key]) => key !== 'projects'))

for (const [key, sourceValue] of Object.entries(sourceSettings)) {
  const targetValue = settingsDocument?.[key]
  if (assetFields.has(key)) {
    const sourceHasAsset = key === 'cvFile' ? Boolean(sourceValue?.src) : Boolean(sourceValue)
    if (sourceHasAsset !== Boolean(targetValue?.asset?._ref)) {
      mismatchedSettingsFields.push(key)
    }
  } else if (Array.isArray(sourceValue)) {
    if (!Array.isArray(targetValue)) missingSettingsFields.push(key)
    else if (targetValue.length !== sourceValue.length) mismatchedSettingsFields.push(key)
  } else if (sourceValue && typeof sourceValue === 'object') {
    const hasSourceContent = Object.values(sourceValue).some((value) => value !== '' && value != null)
    if (!hasSourceContent && !targetValue) continue
    if (!targetValue || typeof targetValue !== 'object') missingSettingsFields.push(key)
    else {
      const sourceKeys = Object.keys(sourceValue)
      if (sourceKeys.some((field) => targetValue[field] !== sourceValue[field])) {
        mismatchedSettingsFields.push(key)
      }
    }
  } else if (targetValue === undefined && sourceValue === '' && optionalUrlFields.has(key)) {
    continue
  } else if (targetValue === undefined) {
    missingSettingsFields.push(key)
  } else if (targetValue !== sourceValue) {
    mismatchedSettingsFields.push(key)
  }
}

const assetIds = new Set()
const videoUrls = []
function inspect(value) {
  if (Array.isArray(value)) {
    value.forEach(inspect)
    return
  }
  if (!value || typeof value !== 'object') return
  if (['image', 'file'].includes(value._type) && value.asset?._ref) assetIds.add(value.asset._ref)
  if (typeof value.videoUrl === 'string' && value.videoUrl) videoUrls.push(value.videoUrl)
  Object.values(value).forEach(inspect)
}
documents.forEach(inspect)

const projectBySourceId = new Map(projects.map((project) => [project.legacyId || project._id, project]))
const projectMismatches = []
for (const sourceProject of state.projects) {
  const targetProject = projectBySourceId.get(sourceProject.id)
  if (!targetProject) continue
  for (const field of ['title', 'overview', 'description', 'process', 'finalOutput']) {
    if ((targetProject[field] || '') !== (sourceProject[field] || '')) projectMismatches.push(sourceProject.id)
  }
  for (const field of ['mockups', 'photos']) {
    if (!Array.isArray(targetProject[field]) || targetProject[field].length !== (sourceProject[field] || []).length) {
      projectMismatches.push(sourceProject.id)
    }
  }
}

const ids = [...assetIds]
const existingAssets = new Set()
for (let offset = 0; offset < ids.length; offset += 100) {
  const batch = ids.slice(offset, offset + 100)
  const found = await client.fetch('*[_id in $ids]._id', {ids: batch})
  found.forEach((id) => existingAssets.add(id))
}
const missingAssets = ids.filter((id) => !existingAssets.has(id))
const invalidVideoUrls = videoUrls.filter((value) => {
  try {
    return !['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return true
  }
})

console.log(`Portfolio singleton: ${settings.length === 1 ? 'found' : 'missing or duplicated'}`)
console.log(`Portfolio fields: ${sourceSettings ? Object.keys(sourceSettings).length - missingSettingsFields.length : 0}/${Object.keys(sourceSettings).length}`)
console.log(`Projects: ${projects.length}/${sourceIds.length}`)
console.log(`Asset references: ${ids.length - missingAssets.length}/${ids.length}`)
console.log(`Video URLs: ${videoUrls.length - invalidVideoUrls.length}/${videoUrls.length}`)

if (
  settings.length !== 1 ||
  missingSettingsFields.length ||
  mismatchedSettingsFields.length ||
  projects.length !== sourceIds.length ||
  missingProjects.length ||
  projectMismatches.length ||
  missingAssets.length ||
  invalidVideoUrls.length
) {
  if (missingSettingsFields.length) console.log(`Missing settings fields: ${missingSettingsFields.join(', ')}`)
  if (mismatchedSettingsFields.length) console.log(`Mismatched settings fields: ${[...new Set(mismatchedSettingsFields)].join(', ')}`)
  if (projectMismatches.length) console.log(`Mismatched projects: ${[...new Set(projectMismatches)].length}`)
  throw new Error('Migration validation failed. Review the counts above before cutover.')
}

console.log('Migration validation passed.')
