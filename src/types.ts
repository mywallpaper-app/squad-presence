import type { Gradient, RoomPeerInfo } from '@mywallpaper/sdk'

export type DockLayout = 'row' | 'stack' | 'compact'

export type MoodId = 'online' | 'focus' | 'gaming' | 'listening' | 'chill' | 'afk'

export type PokeKind = 'wave' | 'spark' | 'cheer'

export const LAYOUTS: readonly DockLayout[] = ['row', 'stack', 'compact']

export const MOOD_ORDER: readonly MoodId[] = [
  'online',
  'focus',
  'gaming',
  'listening',
  'chill',
  'afk',
]

export const POKE_KINDS: readonly PokeKind[] = ['wave', 'spark', 'cheer']

export interface MoodVisual {
  readonly color: string
  readonly ringEnd: string
  readonly glow: string
  readonly bgTint: string
}

export const MOOD_VISUALS: Readonly<Record<MoodId, MoodVisual>> = {
  online: {
    color: '#34d399',
    ringEnd: '#2dd4bf',
    glow: 'rgba(52, 211, 153, 0.42)',
    bgTint: 'rgba(52, 211, 153, 0.14)',
  },
  focus: {
    color: '#a78bfa',
    ringEnd: '#818cf8',
    glow: 'rgba(167, 139, 250, 0.44)',
    bgTint: 'rgba(167, 139, 250, 0.15)',
  },
  gaming: {
    color: '#fb7185',
    ringEnd: '#f97316',
    glow: 'rgba(251, 113, 133, 0.46)',
    bgTint: 'rgba(251, 113, 133, 0.16)',
  },
  listening: {
    color: '#38bdf8',
    ringEnd: '#6366f1',
    glow: 'rgba(56, 189, 248, 0.44)',
    bgTint: 'rgba(56, 189, 248, 0.15)',
  },
  chill: {
    color: '#fbbf24',
    ringEnd: '#fb923c',
    glow: 'rgba(251, 191, 36, 0.40)',
    bgTint: 'rgba(251, 191, 36, 0.14)',
  },
  afk: {
    color: '#94a3b8',
    ringEnd: '#64748b',
    glow: 'rgba(148, 163, 184, 0.22)',
    bgTint: 'rgba(148, 163, 184, 0.12)',
  },
}

export interface SquadOptions {
  layout: DockLayout
  avatarSize: number
  surfaceOpacity: number
  cornerRadius: number
  accentGradient: Gradient
  showActivity: boolean
  soloPreview: boolean
  opacity: number
}

export interface SelfPresenceState {
  mood: MoodId
  activity: string
}

export interface MemberView {
  id: string
  handle: string
  displayName: string
  color: string
  avatarUrl?: string
  mood: MoodId
  activity: string
  isSelf: boolean
  isPreview: boolean
}

export interface RemotePeerState {
  peer: RoomPeerInfo
  mood: MoodId
  activity: string
  updatedAt: number
}

export const STORAGE_KEY = 'squad-presence-v2'
export const MAX_ACTIVITY_BYTES = 46

const utf8Encoder = new TextEncoder()

export function isMoodId(value: unknown): value is MoodId {
  return typeof value === 'string' && (MOOD_ORDER as readonly string[]).includes(value)
}

export function isPokeKind(value: unknown): value is PokeKind {
  return typeof value === 'string' && (POKE_KINDS as readonly string[]).includes(value)
}

/** Cleans control chars and truncates safely to `maxBytes` UTF-8 bytes without splitting surrogate pairs. */
export function sanitizeShortText(raw: unknown, maxBytes = MAX_ACTIVITY_BYTES): string {
  if (typeof raw !== 'string') return ''
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim()
  if (!cleaned) return ''
  if (utf8Encoder.encode(cleaned).length <= maxBytes) return cleaned

  let out = ''
  let bytes = 0
  for (const ch of cleaned) {
    const chBytes = utf8Encoder.encode(ch).length
    if (bytes + chBytes > maxBytes) break
    out += ch
    bytes += chBytes
  }
  return out.trimEnd()
}

export function parsePersistedSelf(raw: unknown, fallbackActivity: string): SelfPresenceState {
  if (!raw || typeof raw !== 'object') {
    return { mood: 'focus', activity: fallbackActivity }
  }
  const rec = raw as Record<string, unknown>
  const mood: MoodId = isMoodId(rec.mood) ? rec.mood : 'focus'
  const activity = typeof rec.activity === 'string' ? sanitizeShortText(rec.activity) : fallbackActivity
  return { mood, activity }
}

export function serializePersistedSelf(state: SelfPresenceState): { v: number; mood: MoodId; activity: string } {
  return {
    v: 2,
    mood: state.mood,
    activity: sanitizeShortText(state.activity),
  }
}
