import { connect, sanitizeAvatarUrl, type Rect, type RoomPeerInfo, type SettingsOf } from '@mywallpaper/sdk'
import definition from '../addon.ts'
import { PREVIEW_AVATARS, formatHandle } from './avatars.ts'
import { normalizeGradient } from './gradient.ts'
import { TEXT_BY_LANG, type UiTexts } from './i18n.ts'
import { PresenceUi, type RoomModeBadge } from './presence-ui.ts'
import {
  LAYOUTS,
  MAX_ACTIVITY_BYTES,
  MOOD_ORDER,
  STORAGE_KEY,
  isMoodId,
  parsePersistedSelf,
  sanitizeShortText,
  serializePersistedSelf,
  type DockLayout,
  type MemberView,
  type RemotePeerState,
  type SelfPresenceState,
  type SquadOptions,
} from './types.ts'

type Settings = SettingsOf<typeof definition>

const num = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback)
const clamp = (v: number, lo: number, hi: number): number => (v <= lo ? lo : v >= hi ? hi : v)
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback

function optionsOf(settings: Partial<Settings> | undefined): SquadOptions {
  const s = settings ?? {}
  return {
    layout: oneOf<DockLayout>(s.layout, LAYOUTS, 'row'),
    avatarSize: clamp(Math.round(num(s.avatarSize, 44) / 4) * 4, 32, 64),
    surfaceOpacity: clamp(num(s.surfaceOpacity, 0.75), 0, 0.95),
    cornerRadius: clamp(Math.round(num(s.cornerRadius, 22) / 2) * 2, 8, 36),
    accentGradient: normalizeGradient(s.accentGradient),
    showActivity: bool(s.showActivity, true),
    soloPreview: bool(s.soloPreview, true),
    opacity: clamp(num(s.opacity, 0.95), 0.2, 1),
  }
}

const mw = await connect(definition)

let opts = optionsOf(mw.settings)
let texts: UiTexts = mw.texts(TEXT_BY_LANG)
let disposed = false
let suspended = !mw.running()

// Load persisted self presence (mood + activity) from mw.storage
let selfState: SelfPresenceState = {
  mood: 'focus',
  activity: texts.defaultSelfActivity,
}
try {
  const saved = await mw.storage.get(STORAGE_KEY)
  if (saved !== undefined) {
    selfState = parsePersistedSelf(saved, texts.defaultSelfActivity)
  }
} catch {
  // Gracefully retain defaults when storage is unavailable
}

// Remote peers state directory (`mw.room`)
const remotePeers = new Map<string, RemotePeerState>()
let roomActive = mw.room.active
let roomPaused = mw.room.paused

function seedPeers(peers: readonly RoomPeerInfo[]): void {
  const liveIds = new Set<string>()
  const now = Date.now()
  for (const peer of peers) {
    liveIds.add(peer.id)
    const prev = remotePeers.get(peer.id)
    if (prev) {
      prev.peer = peer
    } else {
      remotePeers.set(peer.id, {
        peer,
        mood: 'online',
        activity: '',
        updatedAt: now,
      })
    }
  }
  for (const id of [...remotePeers.keys()]) {
    if (!liveIds.has(id)) remotePeers.delete(id)
  }
}

if (mw.room.peers.length > 0) {
  seedPeers(mw.room.peers)
}

function buildPreviewFriends(): MemberView[] {
  return [
    {
      id: '__preview_chloe__',
      handle: 'chloe',
      displayName: '@chloe',
      color: '#fb7185',
      avatarUrl: PREVIEW_AVATARS.chloe,
      mood: 'gaming',
      activity: texts.previewActivities.chloe,
      isSelf: false,
      isPreview: true,
    },
    {
      id: '__preview_kenji__',
      handle: 'kenji',
      displayName: '@kenji',
      color: '#a78bfa',
      avatarUrl: PREVIEW_AVATARS.kenji,
      mood: 'focus',
      activity: texts.previewActivities.kenji,
      isSelf: false,
      isPreview: true,
    },
    {
      id: '__preview_maya__',
      handle: 'maya',
      displayName: '@maya',
      color: '#38bdf8',
      avatarUrl: PREVIEW_AVATARS.maya,
      mood: 'listening',
      activity: texts.previewActivities.maya,
      isSelf: false,
      isPreview: true,
    },
  ]
}

function buildSquadView(): { members: MemberView[]; modeBadge: RoomModeBadge } {
  const hasLivePeers = roomActive && !roomPaused && remotePeers.size > 0
  const showPreview = !hasLivePeers && opts.soloPreview

  const selfMember: MemberView = {
    id: '__self__',
    handle: texts.selfLabel,
    displayName: texts.selfLabel,
    color: '#818cf8',
    avatarUrl: showPreview ? PREVIEW_AVATARS.self : undefined,
    mood: selfState.mood,
    activity: selfState.activity,
    isSelf: true,
    isPreview: showPreview,
  }

  if (hasLivePeers) {
    const peers: MemberView[] = []
    for (const entry of remotePeers.values()) {
      peers.push({
        id: entry.peer.id,
        handle: entry.peer.handle,
        displayName: formatHandle(entry.peer.handle),
        color: entry.peer.color || '#818cf8',
        avatarUrl: sanitizeAvatarUrl(entry.peer.avatarUrl),
        mood: entry.mood,
        activity: entry.activity,
        isSelf: false,
        isPreview: false,
      })
    }
    return { members: [selfMember, ...peers], modeBadge: 'live' }
  }

  if (showPreview) {
    return { members: [selfMember, ...buildPreviewFriends()], modeBadge: 'preview' }
  }

  return {
    members: [selfMember],
    modeBadge: roomActive && roomPaused ? 'paused' : 'solo',
  }
}

// Persisted storage debounce
let saveTimer: number | null = null
function persistSelf(immediate = false): void {
  if (disposed) return
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer)
    saveTimer = null
  }
  const write = () => {
    if (disposed) return
    void mw.storage.set(STORAGE_KEY, serializePersistedSelf(selfState)).catch(() => void 0)
  }
  if (immediate) {
    write()
  } else {
    saveTimer = window.setTimeout(() => {
      saveTimer = null
      write()
    }, 520)
  }
}

// Room `presence` state broadcast (<= 1 Hz with trailing flush)
const STATE_MIN_INTERVAL_MS = 1050
let lastStateSentAt = 0
let stateFlushTimer: number | null = null

function sendPresenceNow(): void {
  if (disposed || !roomActive || roomPaused) return
  lastStateSentAt = performance.now()
  mw.room.setState('presence', {
    mood: selfState.mood,
    activity: sanitizeShortText(selfState.activity, MAX_ACTIVITY_BYTES),
  })
}

function broadcastPresence(force = false): void {
  if (disposed || !roomActive || roomPaused) return
  const elapsed = performance.now() - lastStateSentAt
  if (force || elapsed >= STATE_MIN_INTERVAL_MS) {
    if (stateFlushTimer !== null) {
      window.clearTimeout(stateFlushTimer)
      stateFlushTimer = null
    }
    sendPresenceNow()
    return
  }
  if (stateFlushTimer === null) {
    stateFlushTimer = window.setTimeout(() => {
      stateFlushTimer = null
      sendPresenceNow()
    }, Math.max(40, STATE_MIN_INTERVAL_MS - elapsed))
  }
}

// Room `poke` pulse rate limiter (<= 2 Hz)
const POKE_MIN_INTERVAL_MS = 520
let lastPokeSentAt = 0
let previewReplyTimer: number | null = null

function sendWaveToMember(member: MemberView): void {
  const now = performance.now()
  if (now - lastPokeSentAt < POKE_MIN_INTERVAL_MS) return
  lastPokeSentAt = now

  ui.triggerPokeEffect(member.id, texts.wavedAtToast(member.displayName))

  if (!member.isPreview && roomActive && !roomPaused) {
    mw.room.pulse('poke', {
      target: sanitizeShortText(member.id, MAX_ACTIVITY_BYTES),
      kind: 'wave',
    })
    return
  }

  // Charming preview wave-back so creators can verify both outbound and inbound poke polish
  if (member.isPreview) {
    if (previewReplyTimer !== null) {
      window.clearTimeout(previewReplyTimer)
    }
    previewReplyTimer = window.setTimeout(() => {
      previewReplyTimer = null
      if (disposed) return
      ui.triggerPokeEffect('__self__', texts.wavedBackToast(member.displayName))
    }, 950)
  }
}

let lastCatchKey = ''
let catchRafId: number | null = null

function flushCatchRegions(): void {
  catchRafId = null
  if (disposed) return
  const rects: Rect[] = ui.getCatchRects()
  const key = rects.map((r) => `${r.x},${r.y},${r.w},${r.h}`).join(';')
  if (key === lastCatchKey) return
  lastCatchKey = key
  mw.catchRegions(rects)
}

function scheduleCatchRegions(): void {
  if (disposed || catchRafId !== null) return
  catchRafId = window.requestAnimationFrame(flushCatchRegions)
}

const ui = new PresenceUi(document.body, opts, texts, selfState, {
  onSelfChange: (next, immediate) => {
    selfState = next
    refreshSquad()
    persistSelf(immediate)
    broadcastPresence(immediate)
  },
  onWavePeer: (member) => {
    sendWaveToMember(member)
  },
  onCatchRegionsNeeded: () => {
    scheduleCatchRegions()
  },
})

function refreshSquad(): void {
  const view = buildSquadView()
  ui.setSquad(view.members, view.modeBadge)
}

ui.setSuspended(suspended)
refreshSquad()
flushCatchRegions()

// Live Presence (`mw.room`) listeners
const stopRoomPeers = mw.room.onPeers((peers, status) => {
  if (disposed) return
  const wasActive = roomActive && !roomPaused
  roomActive = status.active
  roomPaused = status.paused
  seedPeers(peers)
  refreshSquad()
  if (roomActive && !roomPaused && (!wasActive || peers.length > 0)) {
    broadcastPresence(true)
  }
})

const stopRoomState = mw.room.onState('presence', (pkt) => {
  if (disposed) return
  const entry = remotePeers.get(pkt.peer)
  if (!entry) return
  if (isMoodId(pkt.values.mood)) {
    entry.mood = pkt.values.mood
  }
  if (typeof pkt.values.activity === 'string') {
    entry.activity = sanitizeShortText(pkt.values.activity, MAX_ACTIVITY_BYTES)
  }
  entry.updatedAt = Date.now()
  refreshSquad()
})

const pokeCooldownByPeer = new Map<string, number>()

const stopRoomPulse = mw.room.onPulse('poke', (pkt) => {
  if (disposed || !roomActive || roomPaused) return
  const sender = remotePeers.get(pkt.peer)
  if (!sender) return
  const target = typeof pkt.values.target === 'string' ? pkt.values.target.trim() : '*'
  if (target && target !== '*' && target !== '__self__' && target !== mw.room.cloud.author) {
    // Directed poke targeting a specific other peer in the room: ignore here.
    if (remotePeers.has(target)) return
  }
  const now = performance.now()
  const prevAt = pokeCooldownByPeer.get(pkt.peer) ?? 0
  if (now - prevAt < 1500) return
  pokeCooldownByPeer.set(pkt.peer, now)
  const senderHandle = formatHandle(sender.peer.handle)
  ui.triggerPokeEffect(sender.peer.id, texts.wavedBackToast(senderHandle))
  ui.triggerPokeEffect('__self__')
})

const stopRoomLeft = mw.room.onPeerLeft((peerId) => {
  if (disposed) return
  if (remotePeers.delete(peerId)) {
    refreshSquad()
  }
})

// Settings & Surroundings listeners
const stopSettings = mw.onSettings((nextSettings) => {
  if (disposed) return
  const prevSolo = opts.soloPreview
  opts = optionsOf(nextSettings)
  ui.setOptions(opts)
  if (prevSolo !== opts.soloPreview) {
    refreshSquad()
  }
  scheduleCatchRegions()
})

const stopSurroundings = mw.onSurroundings(() => {
  if (disposed) return
  texts = mw.texts(TEXT_BY_LANG)
  ui.setTexts(texts)
  refreshSquad()
  scheduleCatchRegions()
})

// Add-on Commands
const stopCmdMood = mw.onCommand('mood.cycle', () => {
  const idx = MOOD_ORDER.indexOf(selfState.mood)
  const nextMood = MOOD_ORDER[(idx + 1) % MOOD_ORDER.length]!
  selfState = { ...selfState, mood: nextMood }
  ui.setSelfState(selfState, false)
  refreshSquad()
  persistSelf(true)
  broadcastPresence(true)
  return {}
})

const stopCmdPoke = mw.onCommand('poke.squad', () => {
  const view = buildSquadView()
  const friends = view.members.filter((m) => !m.isSelf)
  if (friends.length === 0) {
    ui.showToast(texts.soloWaveHint)
    return {}
  }
  for (const friend of friends) {
    ui.triggerPokeEffect(friend.id)
  }
  ui.showToast(texts.waveSquadToast(friends.length))
  if (roomActive && !roomPaused && remotePeers.size > 0) {
    const now = performance.now()
    if (now - lastPokeSentAt >= POKE_MIN_INTERVAL_MS) {
      lastPokeSentAt = now
      mw.room.pulse('poke', { target: '*', kind: 'wave' })
    }
  }
  return {}
})

// Lifecycle hooks (never use window unload)
const stopSuspend = mw.onSuspend(() => {
  suspended = true
  if (previewReplyTimer !== null) {
    window.clearTimeout(previewReplyTimer)
    previewReplyTimer = null
  }
  if (catchRafId !== null) {
    window.cancelAnimationFrame(catchRafId)
    catchRafId = null
  }
  ui.setSuspended(true)
})

const stopResume = mw.onResume(() => {
  suspended = false
  ui.setSuspended(false)
  scheduleCatchRegions()
})

const stopDispose = mw.onDispose(() => {
  if (disposed) return
  disposed = true
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer)
    saveTimer = null
  }
  if (stateFlushTimer !== null) {
    window.clearTimeout(stateFlushTimer)
    stateFlushTimer = null
  }
  if (previewReplyTimer !== null) {
    window.clearTimeout(previewReplyTimer)
    previewReplyTimer = null
  }
  if (catchRafId !== null) {
    window.cancelAnimationFrame(catchRafId)
    catchRafId = null
  }
  stopRoomPeers()
  stopRoomState()
  stopRoomPulse()
  stopRoomLeft()
  stopSettings()
  stopSurroundings()
  stopCmdMood()
  stopCmdPoke()
  stopSuspend()
  stopResume()
  stopDispose()
  ui.dispose()
})

if (roomActive && !roomPaused) {
  broadcastPresence(true)
}

mw.ready()
