import { parseColorRgba } from './gradient.ts'
import type { MoodId } from './types.ts'

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`
}

/**
 * Art-directed minimalist editorial studio portraits used cleanly in Solo Preview
 * so the dock showcases realistic circular profile avatars with zero external fetches.
 */
export const PREVIEW_AVATARS = {
  self: svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="bg" cx="28%" cy="20%" r="88%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="50%" stop-color="#4f46e5"/>
          <stop offset="100%" stop-color="#17153b"/>
        </radialGradient>
        <linearGradient id="hood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#24314a"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <linearGradient id="skin" x1="0.1" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stop-color="#fbd2b0"/>
          <stop offset="100%" stop-color="#dfa27b"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg)"/>
      <circle cx="94" cy="22" r="34" fill="#6ee7f9" opacity="0.26"/>
      <circle cx="22" cy="96" r="28" fill="#f472b6" opacity="0.18"/>
      <path d="M12 124 C18 89 37 81 60 81 C83 81 102 89 108 124 Z" fill="url(#hood)"/>
      <path d="M41 84 Q60 98 79 84" fill="none" stroke="#6ee7f9" stroke-width="2.8" stroke-linecap="round" opacity="0.82"/>
      <rect x="51" y="69" width="18" height="19" rx="8" fill="#d4936b"/>
      <ellipse cx="60" cy="51" rx="24.5" ry="27" fill="url(#skin)"/>
      <path d="M34 46 C34 21 51 15 65 16 C81 17 88 29 86 48 C82 36 74 31 61 32 C48 32 41 37 34 46 Z" fill="#151829"/>
      <path d="M45 20 C56 14 74 16 81 27 C72 24 59 24 45 30 Z" fill="#37416b" opacity="0.72"/>
      <circle cx="50" cy="52" r="2.8" fill="#15192b"/>
      <circle cx="70" cy="52" r="2.8" fill="#15192b"/>
      <circle cx="49.1" cy="51" r="1" fill="#ffffff"/>
      <circle cx="69.1" cy="51" r="1" fill="#ffffff"/>
      <path d="M53.5 64 Q60 68.5 66.5 64" fill="none" stroke="#9e5d41" stroke-width="2.3" stroke-linecap="round"/>
      <ellipse cx="42.5" cy="58" rx="4.3" ry="2.2" fill="#f472b6" opacity="0.24"/>
      <ellipse cx="77.5" cy="58" rx="4.3" ry="2.2" fill="#f472b6" opacity="0.24"/>
    </svg>
  `),
  chloe: svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="bg" cx="26%" cy="20%" r="88%">
          <stop offset="0%" stop-color="#fb7185"/>
          <stop offset="54%" stop-color="#be185d"/>
          <stop offset="100%" stop-color="#290e33"/>
        </radialGradient>
        <linearGradient id="skin" x1="0.1" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stop-color="#ffe4ce"/>
          <stop offset="100%" stop-color="#ebb695"/>
        </linearGradient>
        <linearGradient id="hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#321c47"/>
          <stop offset="100%" stop-color="#140c21"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg)"/>
      <circle cx="22" cy="22" r="34" fill="#fda4af" opacity="0.28"/>
      <path d="M25 50 C23 20 42 12 60 12 C78 12 97 20 95 50 L99 95 C89 102 31 102 21 95 Z" fill="url(#hair)"/>
      <path d="M14 124 C19 92 39 84 60 84 C81 84 101 92 106 124 Z" fill="#1e1430"/>
      <path d="M45 86 L60 98 L75 86" fill="none" stroke="#fb7185" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="52" y="70" width="16" height="18" rx="7" fill="#dfa586"/>
      <ellipse cx="60" cy="53" rx="22.5" ry="25" fill="url(#skin)"/>
      <path d="M36 47 C40 27 53 22 69 25 C77 27 83 35 84 47 C76 38 67 36 55 37 C46 37 41 41 36 47 Z" fill="url(#hair)"/>
      <path d="M31 46 C31 20 89 20 89 46" fill="none" stroke="#fb7185" stroke-width="4.4" stroke-linecap="round"/>
      <rect x="27" y="42" width="9" height="22" rx="4.5" fill="#1f172b" stroke="#fda4af" stroke-width="1.6"/>
      <rect x="84" y="42" width="9" height="22" rx="4.5" fill="#1f172b" stroke="#fda4af" stroke-width="1.6"/>
      <circle cx="51" cy="54" r="2.7" fill="#1d132e"/>
      <circle cx="69" cy="54" r="2.7" fill="#1d132e"/>
      <circle cx="50.1" cy="53" r="1" fill="#ffffff"/>
      <circle cx="68.1" cy="53" r="1" fill="#ffffff"/>
      <path d="M54.5 65 Q60 69.5 65.5 65" fill="none" stroke="#ba665b" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="43.5" cy="59.5" rx="4.1" ry="2.2" fill="#fb7185" opacity="0.3"/>
      <ellipse cx="76.5" cy="59.5" rx="4.1" ry="2.2" fill="#fb7185" opacity="0.3"/>
    </svg>
  `),
  kenji: svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="bg" cx="74%" cy="18%" r="88%">
          <stop offset="0%" stop-color="#c084fc"/>
          <stop offset="54%" stop-color="#4338ca"/>
          <stop offset="100%" stop-color="#141236"/>
        </radialGradient>
        <linearGradient id="skin" x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stop-color="#fadac0"/>
          <stop offset="100%" stop-color="#ddb08d"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg)"/>
      <circle cx="96" cy="22" r="32" fill="#ddd6fe" opacity="0.24"/>
      <path d="M13 124 C19 91 38 82 60 82 C82 82 101 91 107 124 Z" fill="#1b2138"/>
      <path d="M46 84 L60 96 L74 84" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="51" y="69" width="18" height="19" rx="7" fill="#d1a07e"/>
      <ellipse cx="60" cy="51" rx="23.5" ry="26" fill="url(#skin)"/>
      <path d="M33 49 C32 22 49 13 66 15 C82 17 89 31 87 49 C81 35 71 31 58 33 C47 35 40 39 33 49 Z" fill="#111426"/>
      <rect x="41" y="46" width="16" height="11.5" rx="5" fill="rgba(255,255,255,0.14)" stroke="#eef2ff" stroke-width="2"/>
      <rect x="63" y="46" width="16" height="11.5" rx="5" fill="rgba(255,255,255,0.14)" stroke="#eef2ff" stroke-width="2"/>
      <line x1="57" y1="51.5" x2="63" y2="51.5" stroke="#eef2ff" stroke-width="2"/>
      <circle cx="49" cy="51.8" r="2.4" fill="#121626"/>
      <circle cx="71" cy="51.8" r="2.4" fill="#121626"/>
      <circle cx="48.2" cy="51" r="0.9" fill="#ffffff"/>
      <circle cx="70.2" cy="51" r="0.9" fill="#ffffff"/>
      <path d="M54.5 64.5 Q60 67.8 65.5 64.5" fill="none" stroke="#9e694d" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
  `),
  maya: svgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <radialGradient id="bg" cx="28%" cy="22%" r="88%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="54%" stop-color="#0284c7"/>
          <stop offset="100%" stop-color="#0a2240"/>
        </radialGradient>
        <linearGradient id="skin" x1="0.1" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stop-color="#dfa37b"/>
          <stop offset="100%" stop-color="#ba7852"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#bg)"/>
      <circle cx="26" cy="22" r="34" fill="#7dd3fc" opacity="0.28"/>
      <circle cx="35" cy="36" r="17" fill="#1d1429"/>
      <circle cx="85" cy="36" r="17" fill="#1d1429"/>
      <circle cx="60" cy="32" r="29" fill="#1d1429"/>
      <path d="M14 124 C19 92 39 83 60 83 C81 83 101 92 106 124 Z" fill="#17243b"/>
      <path d="M44 85 Q60 96 76 85" fill="none" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="52" y="70" width="16" height="18" rx="7" fill="#a86a46"/>
      <ellipse cx="60" cy="53" rx="22.5" ry="24.5" fill="url(#skin)"/>
      <path d="M32 47 C32 22 88 22 88 47" fill="none" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round"/>
      <rect x="28" y="45" width="9" height="20" rx="4.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.7"/>
      <rect x="83" y="45" width="9" height="20" rx="4.5" fill="#0f172a" stroke="#38bdf8" stroke-width="1.7"/>
      <path d="M46.5 53.5 Q51 49.5 55.5 53.5" fill="none" stroke="#1c1524" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M64.5 53.5 Q69 49.5 73.5 53.5" fill="none" stroke="#1c1524" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M53.5 64.5 Q60 69.5 66.5 64.5" fill="none" stroke="#6f3b26" stroke-width="2.3" stroke-linecap="round"/>
      <ellipse cx="44" cy="59.5" rx="4.1" ry="2.2" fill="#fb7185" opacity="0.26"/>
      <ellipse cx="76" cy="59.5" rx="4.1" ry="2.2" fill="#fb7185" opacity="0.26"/>
    </svg>
  `),
} as const

export function formatHandle(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return '@friend'
  const base = trimmed.startsWith('@') ? trimmed : `@${trimmed}`
  return base.length > 18 ? `${base.slice(0, 17)}…` : base
}

export function extractInitials(raw: string): string {
  const clean = raw.replace(/^@+/, '').trim()
  if (!clean) return '?'
  const parts = clean.split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) {
    const a = [...parts[0]!][0] ?? ''
    const b = [...parts[1]!][0] ?? ''
    return (a + b).toUpperCase()
  }
  const chars = [...clean]
  return chars.slice(0, 2).join('').toUpperCase()
}

export function buildMonogramGradient(colorHex: string): string {
  const c = parseColorRgba(colorHex) ?? { r: 129, g: 140, b: 248, a: 1 }
  const r1 = Math.min(255, Math.round(c.r * 0.92 + 32))
  const g1 = Math.min(255, Math.round(c.g * 0.92 + 28))
  const b1 = Math.min(255, Math.round(c.b * 0.92 + 36))
  const r2 = Math.max(12, Math.round(c.r * 0.36 + 10))
  const g2 = Math.max(14, Math.round(c.g * 0.36 + 12))
  const b2 = Math.max(22, Math.round(c.b * 0.42 + 22))
  return `radial-gradient(circle at 28% 22%, rgb(${r1},${g1},${b1}) 0%, rgb(${r2},${g2},${b2}) 100%)`
}

/** Crisp vector micro-icons (14×14 viewBox) for the 6 mood badges and mood picker chips. */
export function moodIconSvg(mood: MoodId): string {
  switch (mood) {
    case 'online':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="4.2" fill="currentColor"/></svg>`
    case 'focus':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.6"/><circle cx="8" cy="8" r="1.9" fill="currentColor"/></svg>`
    case 'gaming':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.2" y="4.6" width="11.6" height="6.8" rx="3.4" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 6.8v2.4M4.3 8h2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="10.4" cy="7.3" r="0.85" fill="currentColor"/><circle cx="11.7" cy="8.7" r="0.85" fill="currentColor"/></svg>`
    case 'listening':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.2 9.2V8a4.8 4.8 0 0 1 9.6 0v1.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><rect x="2.4" y="8.4" width="2.4" height="4.2" rx="1.2" fill="currentColor"/><rect x="11.2" y="8.4" width="2.4" height="4.2" rx="1.2" fill="currentColor"/></svg>`
    case 'chill':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.4l1.2 3.3 3.4 1.1-3.4 1.1L8 11.2 6.8 7.9 3.4 6.8l3.4-1.1L8 2.4z" fill="currentColor"/><circle cx="12.2" cy="11.8" r="1.1" fill="currentColor" opacity="0.85"/></svg>`
    case 'afk':
      return `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M11.6 10.4A4.9 4.9 0 0 1 6.2 3.6a5 5 0 1 0 6.5 6.5c-.35.15-.72.25-1.1.3z" fill="currentColor"/></svg>`
  }
}

export const EDIT_ICON_SVG = `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10.9 2.9l2.2 2.2-6.9 6.9-2.7.5.5-2.7 6.9-6.9z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/></svg>`

export const CLOSE_ICON_SVG = `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
