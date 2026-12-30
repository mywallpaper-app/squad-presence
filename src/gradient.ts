import type { Gradient } from '@mywallpaper/sdk'

export const DEFAULT_ACCENT_GRADIENT: Gradient = {
  kind: 'linear',
  angle: 135,
  stops: [
    { at: 0, color: '#6ee7f9' },
    { at: 0.5, color: '#818cf8' },
    { at: 1, color: '#f472b6' },
  ],
}

export interface Rgba {
  r: number
  g: number
  b: number
  a: number
}

const clamp = (v: number, lo: number, hi: number): number => (v <= lo ? lo : v >= hi ? hi : v)

export function parseColorRgba(input: string): Rgba | null {
  const s = input.trim()
  if (s.startsWith('#')) {
    const hex = s.slice(1)
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0]! + hex[0]!, 16)
      const g = parseInt(hex[1]! + hex[1]!, 16)
      const b = parseInt(hex[2]! + hex[2]!, 16)
      const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) / 255 : 1
      if ([r, g, b, a].every(Number.isFinite)) return { r, g, b, a }
      return null
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16)
      const g = parseInt(hex.slice(2, 4), 16)
      const b = parseInt(hex.slice(4, 6), 16)
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
      if ([r, g, b, a].every(Number.isFinite)) return { r, g, b, a }
      return null
    }
  }
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(s)
  if (m) {
    return {
      r: clamp(Number(m[1]), 0, 255),
      g: clamp(Number(m[2]), 0, 255),
      b: clamp(Number(m[3]), 0, 255),
      a: m[4] !== undefined ? clamp(Number(m[4]), 0, 1) : 1,
    }
  }
  return null
}

export function normalizeGradient(raw: unknown): Gradient {
  if (!raw || typeof raw !== 'object') return DEFAULT_ACCENT_GRADIENT
  const g = raw as Partial<Gradient>
  const kind: 'linear' | 'radial' = g.kind === 'radial' ? 'radial' : 'linear'
  const angle = typeof g.angle === 'number' && Number.isFinite(g.angle) ? g.angle : 135
  const rawStops = Array.isArray(g.stops) ? g.stops : []
  const stops = rawStops
    .filter(
      (s): s is { at: number; color: string } =>
        !!s &&
        typeof s === 'object' &&
        typeof s.at === 'number' &&
        Number.isFinite(s.at) &&
        typeof s.color === 'string' &&
        parseColorRgba(s.color.trim()) !== null,
    )
    .map((s) => ({ at: clamp(s.at, 0, 1), color: s.color.trim() }))
    .sort((a, b) => a.at - b.at)

  if (stops.length === 0) return DEFAULT_ACCENT_GRADIENT
  if (stops.length === 1) {
    const only = stops[0]!
    return {
      kind,
      angle,
      stops: [
        { at: 0, color: only.color },
        { at: 1, color: only.color },
      ],
    }
  }
  return { kind, angle, stops }
}

export function gradientToCss(gradient: Gradient, angleOverride?: number): string {
  const stopList = gradient.stops
    .map((s) => `${s.color} ${(clamp(s.at, 0, 1) * 100).toFixed(1)}%`)
    .join(', ')
  if (gradient.kind === 'radial') {
    return `radial-gradient(circle at 30% 28%, ${stopList})`
  }
  const angle = angleOverride !== undefined ? angleOverride : gradient.angle
  return `linear-gradient(${angle.toFixed(1)}deg, ${stopList})`
}

/** Builds a smooth seamless conic ring using the gradient's stops (wrapping cleanly back to stop 0). */
export function gradientToConicRingCss(gradient: Gradient): string {
  const stops = gradient.stops
  const first = stops[0]!
  const parts: string[] = []
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i]!
    const pct = clamp(s.at, 0, 1) * 86
    parts.push(`${s.color} ${pct.toFixed(1)}%`)
  }
  parts.push(`${first.color} 100%`)
  const fromDeg = gradient.kind === 'linear' ? ((gradient.angle % 360) + 360) % 360 : 135
  return `conic-gradient(from ${fromDeg.toFixed(1)}deg, ${parts.join(', ')})`
}

export function sampleGradientCss(gradient: Gradient, t: number, alphaScale = 1): string {
  const pos = clamp(t, 0, 1)
  const stops = gradient.stops
  const parsed = stops.map((s) => ({
    at: clamp(s.at, 0, 1),
    c: parseColorRgba(s.color) ?? { r: 129, g: 140, b: 248, a: 1 },
  }))
  const first = parsed[0]!
  const last = parsed[parsed.length - 1]!

  let c: Rgba
  if (pos <= first.at) {
    c = first.c
  } else if (pos >= last.at) {
    c = last.c
  } else {
    let idx = 0
    while (idx < parsed.length - 2 && parsed[idx + 1]!.at < pos) idx++
    const a = parsed[idx]!
    const b = parsed[idx + 1]!
    const span = b.at - a.at
    const f = span > 1e-6 ? clamp((pos - a.at) / span, 0, 1) : 1
    c = {
      r: a.c.r + (b.c.r - a.c.r) * f,
      g: a.c.g + (b.c.g - a.c.g) * f,
      b: a.c.b + (b.c.b - a.c.b) * f,
      a: a.c.a + (b.c.a - a.c.a) * f,
    }
  }
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${clamp(c.a * alphaScale, 0, 1).toFixed(3)})`
}
