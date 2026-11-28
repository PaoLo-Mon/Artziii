import {Buffer} from 'node:buffer'
import console from 'node:console'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import {fileURLToPath, URL} from 'node:url'
import {createClient} from '@sanity/client'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repositoryRoot = path.resolve(scriptDir, '../..')
const publicRoot = path.join(repositoryRoot, 'public')
const args = process.argv.slice(2)
const valueAfter = (flag) => {
  const index = args.indexOf(flag)
  return index < 0 ? undefined : args[index + 1]
}
const sourcePath = valueAfter('--sqlite')
const apply = args.includes('--apply')
const confirmProduction = args.includes('--confirm-production')

if (!sourcePath) {
  throw new Error('Provide the source file with --sqlite <path>.')
}

if (apply && !process.env.SANITY_API_TOKEN) {
  throw new Error('Set SANITY_API_TOKEN in the current shell before using --apply.')
}

const projectId = process.env.SANITY_PROJECT_ID || '1modjogp'
const dataset = process.env.SANITY_DATASET || 'production'
if (apply && dataset === 'production' && !confirmProduction) {
  throw new Error('Production writes require both --apply and --confirm-production.')
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: process.env.SANITY_API_VERSION || '2026-11-28',
  useCdn: false,
  perspective: 'published',
  token: apply ? process.env.SANITY_API_TOKEN : undefined,
})

const db = new DatabaseSync(path.resolve(sourcePath), {readOnly: true})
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

if (!state || typeof state !== 'object' || Array.isArray(state)) {
  db.close()
  throw new Error('artziii_state must contain a JSON object.')
}
if (!Array.isArray(state.projects)) {
  db.close()
  throw new Error('The SQLite snapshot must contain a projects array.')
}
for (const project of state.projects) {
  if (!project?.id || !project?.title) {
    db.close()
    throw new Error('Every project needs a source ID and title.')
  }
}

const fileSummary = db.prepare(
  'SELECT COUNT(*) AS count, COALESCE(SUM(length(data)), 0) AS bytes FROM artziii_files',
).get()
const getFile = (key) => {
  if (!key) return null
  const row = db.prepare('SELECT mime, data FROM artziii_files WHERE k = ?').get(key)
  return row ? {mime: row.mime, data: Buffer.from(row.data)} : null
}

const stableKey = (sourceId, index) =>
  createHash('sha1').update(String(sourceId ?? index)).digest('hex').slice(0, 12)

const extensionOf = (value) => {
  const pathname = String(value || '').split(/[?#]/, 1)[0]
  return path.extname(pathname).toLowerCase()
}

const mimeFromExtension = (extension) => ({
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.stl': 'model/stl',
  '.3mf': 'model/3mf',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
}[extension] || 'application/octet-stream')

const isVideo = (type, fileName, source) =>
  type === 'video' ||
  String(type || '').startsWith('video/') ||
  ['.mp4', '.webm', '.mov', '.m4v'].includes(extensionOf(fileName || source))

async function sourceBytes(source, {fileName, blobKey} = {}) {
  if (!source) return null

  if (source === 'idb') {
    const stored = getFile(blobKey)
    if (!stored) throw new Error(`SQLite media record is missing for ${blobKey || 'an unspecified key'}.`)
    return {...stored, fileName}
  }

  if (typeof source !== 'string') {
    throw new Error(`Unsupported media source for ${fileName || 'an unnamed asset'}.`)
  }

  if (source.startsWith('data:')) {
    const match = source.match(/^data:([^;,]+)?(;base64)?,(.*)$/s)
    if (!match) throw new Error(`Invalid data URL for ${fileName || 'an unnamed asset'}.`)
    const data = match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]))
    return {mime: match[1] || mimeFromExtension(extensionOf(fileName)), data, fileName}
  }

  if (/^https?:\/\//i.test(source)) {
    const response = await globalThis.fetch(source, {signal: globalThis.AbortSignal.timeout(30000)})
    if (!response.ok) throw new Error(`Could not download ${fileName || 'media'} (${response.status}).`)
    const data = Buffer.from(await response.arrayBuffer())
    if (data.length > 50 * 1024 * 1024) throw new Error(`${fileName || 'Media'} exceeds the 50 MB import limit.`)
    const mime = response.headers.get('content-type')?.split(';')[0] || mimeFromExtension(extensionOf(source))
    if (mime.startsWith('video/')) {
      throw new Error(`${fileName || 'Video'} must be hosted by a video service, not uploaded as a Sanity file asset.`)
    }
    return {
      mime,
      data,
      fileName: fileName || path.basename(new URL(source).pathname),
    }
  }

  const relativePath = source.replace(/^[/\\]+/, '')
  const localPath = path.resolve(publicRoot, relativePath)
  if (!localPath.startsWith(publicRoot + path.sep)) {
    throw new Error(`Local media path is outside the public directory: ${source}`)
  }
  try {
    return {
      mime: mimeFromExtension(extensionOf(localPath)),
      data: await readFile(localPath),
      fileName: fileName || path.basename(localPath),
    }
  } catch {
    throw new Error(`Local media file was not found in public/: ${source}`)
  }
}

async function uploadAsset(kind, source, options = {}) {
  if (!source) return null
  if (isVideo(options.mediaType, options.fileName, source) && kind === 'file') {
    throw new Error(`${options.fileName || 'Video'} must be hosted by a video service, not uploaded as a Sanity file asset.`)
  }

  if (!apply) {
    if (source === 'idb' && !getFile(options.blobKey)) {
      throw new Error(`SQLite media record is missing for ${options.blobKey || 'an unspecified key'}.`)
    }
    if (typeof source === 'string' && !/^https?:\/\//i.test(source) && !source.startsWith('data:') && source !== 'idb') {
      const localPath = path.resolve(publicRoot, source.replace(/^[/\\]+/, ''))
      if (!localPath.startsWith(publicRoot + path.sep)) throw new Error(`Local media path is outside public/: ${source}`)
      await readFile(localPath).catch(() => { throw new Error(`Local media file was not found in public/: ${source}`) })
    }
    return {_type: kind, asset: {_type: 'reference', _ref: 'dry-run'}}
  }

  const media = await sourceBytes(source, options)
  if (!media) return null
  if (media.data.length > 50 * 1024 * 1024) {
    throw new Error(`${media.fileName || 'Media'} exceeds the 50 MB import limit.`)
  }
  if (kind === 'image' && !media.mime.startsWith('image/')) {
    throw new Error(`${media.fileName || 'Asset'} is not an image (${media.mime}).`)
  }
  if (kind === 'file' && media.mime.startsWith('video/')) {
    throw new Error(`${media.fileName || 'Video'} must be hosted by a video service, not uploaded as a Sanity file asset.`)
  }
  const asset = await client.assets.upload(kind, media.data, {
    filename: media.fileName || options.fileName || 'portfolio-asset',
    contentType: media.mime,
  })
  return {_type: kind, asset: {_type: 'reference', _ref: asset._id}}
}

const toImage = (source, options) => uploadAsset('image', source, options)
const toFile = (source, options) => uploadAsset('file', source, options)

const mapTextItems = (items = []) =>
  items.map((item, index) => ({_key: stableKey(item.id, index), text: item.text || ''}))

async function mapFeaturedItem(item, gallery, index) {
  const mapped = {
    _key: stableKey(item.id, index),
    title: item.title || '',
    caption: item.caption || '',
  }
  const extension = extensionOf(item.fileName || item.src)
  const mediaType = isVideo(item.mediaType, item.fileName, item.src)
    ? 'video'
    : item.mediaType || (['.glb', '.gltf', '.stl', '.3mf'].includes(extension) ? 'model' : 'image')
  mapped.mediaType = mediaType
  const blobKey = item.blobKey || (
    gallery.id === 'featured-main' ? `fa:${item.id}` : `fa:${gallery.id}:${item.id}`
  )

  if (mediaType === 'video' || isVideo(mediaType, item.fileName, item.src)) {
    if (item.src === 'idb') {
      throw new Error(`Uploaded video "${item.fileName || item.id}" needs a video host before it can be migrated.`)
    }
    if (item.src) {
      const url = new URL(item.src)
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error(`Video URL must use HTTP or HTTPS: ${item.fileName || item.id}`)
      }
      mapped.videoUrl = url.toString()
    }
    return mapped
  }

  if (mediaType === 'image') {
    const image = await toImage(item.src, {blobKey, fileName: item.fileName, mediaType})
    if (image) mapped.image = image
  } else {
    const file = await toFile(item.src, {blobKey, fileName: item.fileName, mediaType})
    if (file) mapped.file = file
  }
  return mapped
}

async function mapBoardItem(item, index) {
  const mapped = {...item, _key: stableKey(item.id, index)}
  delete mapped.id
  delete mapped.src
  delete mapped.blobKey

  if (item.type === 'image') {
    const image = await toImage(item.src, {blobKey: item.blobKey || `b:${item.id}`, fileName: item.fileName})
    if (image) mapped.image = image
  } else if (item.type === 'video') {
    if (item.src === 'idb') {
      throw new Error(`Uploaded board video "${item.id}" needs a video host before it can be migrated.`)
    }
    if (item.src && /^https?:\/\//i.test(item.src)) mapped.videoUrl = item.src
  }
  return mapped
}

async function mapProjectMedia(items = []) {
  const mapped = []
  for (const [index, item] of items.entries()) {
    const entry = {
      _key: stableKey(item.id, index),
      title: item.title || '',
      caption: item.caption || '',
    }
    const image = await toImage(item.src, {
      blobKey: item.blobKey,
      fileName: item.fileName,
      mediaType: 'image',
    })
    if (image) entry.image = image
    mapped.push(entry)
  }
  return mapped
}

async function mapSettings() {
  const {logo, image, model, cvFile, fonts = [], featuredGalleries = [], boardItems = [], ...rest} = state
  delete rest.projects
  const settings = {...rest}
  const unset = []

  for (const field of ['spotify', 'spotifyProfile']) {
    if (!settings[field]) {
      delete settings[field]
      unset.push(field)
    }
  }

  const personalInfo = Object.fromEntries(
    Object.entries(state.personalInfo || {}).filter(([, value]) => value !== '' && value != null),
  )
  delete settings.personalInfo
  if (Object.keys(personalInfo).length) settings.personalInfo = personalInfo
  else unset.push('personalInfo')

  const logoAsset = await toImage(logo, {blobKey: 'logo', fileName: 'logo'})
  if (logoAsset) settings.logo = logoAsset
  else unset.push('logo')

  const imageAsset = await toImage(image, {blobKey: 'image', fileName: 'main-image'})
  if (imageAsset) settings.image = imageAsset
  else unset.push('image')

  const modelAsset = await toFile(model, {blobKey: 'model', fileName: state.modelName || 'portfolio-model'})
  if (modelAsset) settings.model = modelAsset
  else unset.push('model')

  settings.cvFile = null
  if (cvFile?.src) {
    const cvAsset = await toFile(cvFile.src, {blobKey: cvFile.blobKey || `cv:${cvFile.id}`, fileName: cvFile.fileName})
    if (cvAsset) settings.cvFile = cvAsset
  }
  if (!settings.cvFile) {
    delete settings.cvFile
    unset.push('cvFile')
  }

  settings.fonts = []
  for (const [index, font] of fonts.entries()) {
    const mapped = {_key: stableKey(font.id, index), name: font.name || '', kind: font.kind || 'google'}
    if (font.kind === 'file') {
      const asset = await toFile(font.data || 'idb', {
        blobKey: `f:${font.id}`,
        fileName: font.fileName || font.name,
      })
      if (asset) mapped.fontFile = asset
    }
    settings.fonts.push(mapped)
  }

  settings.featuredGalleries = []
  for (const [index, gallery] of featuredGalleries.entries()) {
    const mapped = {
      _key: stableKey(gallery.id, index),
      title: gallery.title || '',
      width: gallery.width,
      height: gallery.height,
      x: gallery.x,
      y: gallery.y,
      items: [],
    }
    for (const [itemIndex, item] of (gallery.items || []).entries()) {
      mapped.items.push(await mapFeaturedItem(item, gallery, itemIndex))
    }
    settings.featuredGalleries.push(mapped)
  }

  settings.boardItems = []
  for (const [index, item] of boardItems.entries()) settings.boardItems.push(await mapBoardItem(item, index))

  settings.lines = mapTextItems(state.lines || [])
  settings.ticker = mapTextItems(state.ticker || [])
  settings.spotifyList = (state.spotifyList || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    title: item.title || '',
    ...(item.url ? {url: item.url} : {}),
  }))
  settings.infoItems = (state.infoItems || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    label: item.label || '',
    value: item.value || '',
    show: item.show !== false,
  }))
  settings.socials = (state.socials || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    platform: item.platform || 'website',
    value: item.value || '',
    show: item.show !== false,
  }))
  settings.chatLinks = (state.chatLinks || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    label: item.label || '',
    ...(item.url ? {url: item.url} : {}),
  }))
  settings.education = (state.education || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    degree: item.degree || '',
    school: item.school || '',
    years: item.years || '',
    detail: item.detail || '',
  }))
  settings.achievements = (state.achievements || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    title: item.title || '',
    issuer: item.issuer || '',
    year: item.year || '',
    detail: item.detail || '',
  }))
  settings.skills = (state.skills || []).map((item, index) => ({
    _key: stableKey(item.id, index),
    name: item.name || '',
    category: item.category || '',
    symbol: item.symbol || '',
    style: item.style || 'custom',
  }))

  return {settings, unset}
}

const slugify = (value) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)

async function findExistingProject(sourceId) {
  return client.fetch(
    '*[_type == "project" && (_id == $sourceId || legacyId == $sourceId)][0]{_id, slug}',
    {sourceId},
  )
}

async function uniqueSlug(base, existingId, sourceId) {
  const candidate = base || `project-${stableKey(sourceId, 0)}`
  const duplicates = await client.fetch(
    'count(*[_type == "project" && slug.current == $slug && _id != $existingId])',
    {slug: candidate, existingId: existingId || ''},
  )
  if (!duplicates) return candidate

  const withId = `${candidate}-${stableKey(sourceId, 0).slice(0, 6)}`
  const collisions = await client.fetch(
    'count(*[_type == "project" && slug.current == $slug && _id != $existingId])',
    {slug: withId, existingId: existingId || ''},
  )
  if (collisions) throw new Error(`Could not create a unique project slug for source ${sourceId}.`)
  return withId
}

const projectMatches = []
for (const project of state.projects) {
  const existing = await findExistingProject(project.id)
  projectMatches.push({sourceId: project.id, existing})
}

console.log(`Source: ${path.resolve(sourcePath)}`)
console.log(`Target: ${projectId}/${dataset}`)
console.log(`Portfolio settings: 1`)
console.log(`Projects: ${state.projects.length}`)
console.log(`Existing project matches: ${projectMatches.filter((match) => match.existing).length}`)
console.log(`SQLite media files: ${fileSummary.count} (${fileSummary.bytes} bytes)`)
console.log(`Mode: ${apply ? 'apply' : 'dry run'}`)

const {settings, unset} = await mapSettings()
const preparedProjects = []
for (const {sourceId, existing} of projectMatches) {
  const project = state.projects.find((item) => item.id === sourceId)
  const slug = existing?.slug?.current || await uniqueSlug(slugify(project.title), existing?._id, sourceId)
  preparedProjects.push({
    existing,
    document: {
      _type: 'project',
      legacyId: sourceId,
      title: project.title,
      slug: {_type: 'slug', current: slug},
      overview: project.overview || '',
      description: project.description || '',
      process: project.process || '',
      finalOutput: project.finalOutput || '',
      mockups: await mapProjectMedia(project.mockups || []),
      photos: await mapProjectMedia(project.photos || []),
    },
  })
}

if (apply) {
  const portfolioExists = await client.fetch('*[_id == "portfolio" && _type == "portfolio"][0]{_id}')
  const transaction = client.transaction()
  if (portfolioExists) {
    transaction.patch('portfolio', (patch) => {
      const updated = patch.set(settings)
      return unset.length ? updated.unset(unset) : updated
    })
  } else {
    transaction.create({_id: 'portfolio', _type: 'portfolio', ...settings})
  }

  for (const {existing, document} of preparedProjects) {
    if (existing) {
      const {_type, ...fields} = document
      transaction.patch(existing._id, (patch) => patch.set(fields))
    } else {
      transaction.create(document)
    }
  }
  await transaction.commit()

  console.log('Import completed. No Sanity documents were deleted.')
}

db.close()
