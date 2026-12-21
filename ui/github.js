// Only GitHub's API ever receives the credential. Do not follow redirects or
// use an address returned by the API (including temporary download URLs).
const repository = 'ewxuesong/shizhi-data'
const api = 'https://api.github.com/repos/' + repository
const limit = 12_000_000
const validSha = x => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x)

function encode(snapshot) {
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot))
  if (bytes.length > limit) throw Error('size')
  const chunks = []
  for (let i = 0; i < bytes.length; i += 32768) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 32768)))
  }
  return btoa(chunks.join(''))
}

function decode(blob) {
  if (blob.size > limit) throw Error('size')
  if (blob.encoding !== 'base64' || typeof blob.content !== 'string') throw Error('server')
  if (blob.content.length > limit * 1.5) throw Error('size')
  let raw
  try { raw = atob(blob.content) } catch { throw Error('server') }
  if (raw.length > limit) throw Error('size')
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) }
  catch { throw Error('server') }
}

export function openStore(token) {
  if (typeof token !== 'string' || !token || /\s/.test(token)) throw Error('signin')
  let initialized = false, head = null, retryAt = 0

  async function request(path, { body, etag, object } = {}) {
    if (Date.now() < retryAt) throw Error('rate')
    const headers = {
      Authorization: 'Bearer ' + token,
      Accept: object ? 'application/vnd.github.object+json' : 'application/vnd.github+json'
    }
    if (body) headers['Content-Type'] = 'application/json'
    if (etag) headers['If-None-Match'] = etag
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 35000)
    try {
      const res = await fetch(api + path, {
        method: body ? 'PUT' : 'GET', headers, body,
        cache: 'no-store', redirect: 'error', credentials: 'omit',
        referrerPolicy: 'no-referrer', signal: controller.signal,
        keepalive: !!body && body.length < 60000
      })
      if (res.redirected) throw Error('server')
      if (res.status === 304 && etag) return null
      if (res.status === 409 && body) return { conflict: true }
      if (res.status === 401 || res.status === 404) throw Error('signin')
      if (res.status === 413) throw Error('size')
      if (res.status === 429 || res.status === 403) {
        const delay = Number(res.headers.get('Retry-After'))
        const exhausted = res.headers.get('X-RateLimit-Remaining') === '0'
        if (res.status === 429 || delay || exhausted || /rate limit|abuse/i.test(await res.text())) {
          retryAt = Math.max(Date.now() + (delay || 60) * 1000,
            exhausted ? (Number(res.headers.get('X-RateLimit-Reset')) || 0) * 1000 : 0)
          throw Error('rate')
        }
        throw Error('permission')
      }
      if (!res.ok) throw Error('server')
      const value = await res.json()
      if (!value || typeof value !== 'object') throw Error('server')
      return { value, etag: res.headers.get('etag') }
    } catch (e) {
      if (/^(signin|public|permission|rate|server|size)$/.test(e.message)) throw e
      throw Error('server')
    } finally { clearTimeout(timer) }
  }

  async function verifyPrivate() {
    const { value } = await request('')
    if (value.private !== true || value.full_name !== repository) throw Error('public')
  }

  async function read(name, etag) {
    const result = await request('/contents/' + name + '?ref=main', { object: true, etag })
    if (!result) return null
    let blob = result.value
    const { sha } = blob
    if (!validSha(sha) || (blob.type && blob.type !== 'file')) throw Error('server')
    if (blob.size > limit) throw Error('size')
    // For files over 1 MB, Contents includes only metadata. Fetch the exact
    // immutable blob rather than reading the branch twice across an edit.
    if (blob.encoding === 'none') {
      blob = (await request('/git/blobs/' + sha)).value
      if (blob.sha !== sha) throw Error('server')
    }
    return { value: decode(blob), sha, etag: result.etag }
  }

  async function bootstrap() {
    await verifyPrivate()
    const { value } = await read('bootstrap.json')
    if (!Array.isArray(value?.seed?.rows) || typeof value.icons !== 'string') throw Error('server')
    initialized = true
    return value
  }

  async function requestSync(rev, payload) {
    if (!initialized) throw Error('signin')
    if (payload === undefined) {
      const prior = head
      const result = await read('state.json', prior?.revision === rev ? prior.etag : null)
      if (!result) return { revision: prior.revision, updated: prior.updated }
      const { revision, updated, data } = result.value || {}
      if (!Number.isSafeInteger(revision) || revision < 1 || !Number.isSafeInteger(updated) ||
          !Array.isArray(data?.items) || !data.preferences) throw Error('server')
      if (prior && (revision < prior.revision || (revision === prior.revision && prior.sha !== result.sha))) {
        throw Error('server')
      }
      head = { revision, updated, sha: result.sha, etag: result.etag }
      return rev === revision ? { revision, updated } : { revision, updated, data }
    }

    // Never substitute a newly fetched SHA for the client's edit base.
    // A conflict must go through the workspace's three-way merge first.
    const base = head
    if (!base || base.revision !== rev) return { conflict: true }
    if (!Number.isSafeInteger(rev + 1) || !Array.isArray(payload?.items) || !payload.preferences) {
      throw Error('server')
    }
    const revision = rev + 1, updated = Date.now()
    const content = encode({ revision, updated, data: payload })
    await verifyPrivate()
    const result = await request('/contents/state.json', {
      body: JSON.stringify({ message: '同步拾知 · ' + revision, branch: 'main', sha: base.sha, content })
    })
    if (result.conflict) return { conflict: true }
    const sha = result.value.content?.sha
    if (!validSha(sha)) throw Error('server')
    head = { revision, updated, sha, etag: null }
    return { revision, updated }
  }

  return { bootstrap, requestSync }
}
