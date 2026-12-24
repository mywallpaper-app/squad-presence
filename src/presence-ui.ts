import type { Rect } from '@mywallpaper/sdk'
import {
  CLOSE_ICON_SVG,
  EDIT_ICON_SVG,
  buildMonogramGradient,
  extractInitials,
  moodIconSvg,
} from './avatars.ts'
import {
  gradientToConicRingCss,
  gradientToCss,
  sampleGradientCss,
} from './gradient.ts'
import type { UiTexts } from './i18n.ts'
import {
  MAX_ACTIVITY_BYTES,
  MOOD_ORDER,
  MOOD_VISUALS,
  sanitizeShortText,
  type MemberView,
  type MoodId,
  type SelfPresenceState,
  type SquadOptions,
} from './types.ts'

export type RoomModeBadge = 'live' | 'preview' | 'solo' | 'paused'

export interface PresenceUiCallbacks {
  onSelfChange: (next: SelfPresenceState, immediate: boolean) => void
  onWavePeer: (member: MemberView) => void
  onCatchRegionsNeeded: () => void
}

interface MemberRefs {
  root: HTMLButtonElement
  avatarWrap: HTMLDivElement
  avatarCircle: HTMLDivElement
  avatarImg: HTMLImageElement | null
  avatarUrl: string | undefined
  monogram: HTMLSpanElement
  badge: HTMLSpanElement
  nameEl: HTMLSpanElement
  moodPillEl: HTMLSpanElement | null
  activityEl: HTMLSpanElement | null
  activityTextEl: HTMLSpanElement | null
  tooltipEl: HTMLDivElement | null
  waveBtnEl: HTMLSpanElement | null
  burstEl: HTMLDivElement
  pokeTimer: number | null
}

const clamp = (v: number, lo: number, hi: number): number => (v <= lo ? lo : v >= hi ? hi : v)

export class PresenceUi {
  readonly #host: HTMLElement
  readonly #callbacks: PresenceUiCallbacks

  readonly #stage: HTMLDivElement
  readonly #dockAnchor: HTMLDivElement
  readonly #dock: HTMLDivElement
  readonly #headerEl: HTMLDivElement
  readonly #headerTitleEl: HTMLSpanElement
  readonly #headerCountEl: HTMLSpanElement
  readonly #headerBadgeEl: HTMLSpanElement
  readonly #rowMetaEl: HTMLDivElement
  readonly #rowCountEl: HTMLSpanElement
  readonly #rowModeEl: HTMLSpanElement
  readonly #membersTrack: HTMLDivElement
  readonly #toastEl: HTMLDivElement
  readonly #toastIconEl: HTMLSpanElement
  readonly #toastTextEl: HTMLSpanElement

  readonly #popover: HTMLDivElement
  readonly #popoverTitleEl: HTMLSpanElement
  readonly #popoverMoodLabelEl: HTMLSpanElement
  readonly #popoverActivityLabelEl: HTMLSpanElement
  readonly #moodButtons = new Map<MoodId, HTMLButtonElement>()
  readonly #activityInput: HTMLInputElement
  readonly #activityClearBtn: HTMLButtonElement
  readonly #quickChipsWrap: HTMLDivElement
  readonly #quickChipButtons: HTMLButtonElement[] = []

  readonly #memberRefs = new Map<string, MemberRefs>()
  readonly #resizeObserver: ResizeObserver

  #opts: SquadOptions
  #texts: UiTexts
  #selfState: SelfPresenceState
  #members: MemberView[] = []
  #modeBadge: RoomModeBadge = 'preview'
  #popoverOpen = false
  #toastTimer: number | null = null
  #lastStructureKey = ''
  #disposed = false

  readonly #onDocPointerDown: (ev: PointerEvent) => void
  readonly #onKeyDown: (ev: KeyboardEvent) => void
  readonly #onWindowResize: () => void

  constructor(
    host: HTMLElement,
    opts: SquadOptions,
    texts: UiTexts,
    selfState: SelfPresenceState,
    callbacks: PresenceUiCallbacks,
  ) {
    this.#host = host
    this.#opts = opts
    this.#texts = texts
    this.#selfState = { ...selfState }
    this.#callbacks = callbacks

    // Root stage (transparent, click-through except interactive surfaces)
    this.#stage = document.createElement('div')
    this.#stage.className = 'sp-stage'

    this.#dockAnchor = document.createElement('div')
    this.#dockAnchor.className = 'sp-dock-anchor'

    // Floating wave toast (pointer-events: none)
    this.#toastEl = document.createElement('div')
    this.#toastEl.className = 'sp-toast'
    this.#toastEl.setAttribute('role', 'status')
    this.#toastEl.setAttribute('aria-live', 'polite')
    this.#toastIconEl = document.createElement('span')
    this.#toastIconEl.className = 'sp-toast-icon'
    this.#toastIconEl.textContent = '👋'
    this.#toastTextEl = document.createElement('span')
    this.#toastTextEl.className = 'sp-toast-text'
    this.#toastEl.append(this.#toastIconEl, this.#toastTextEl)

    // Floating glass dock
    this.#dock = document.createElement('div')
    this.#dock.className = 'sp-dock'

    // Stack layout header bar
    this.#headerEl = document.createElement('div')
    this.#headerEl.className = 'sp-stack-header'
    const headerLeft = document.createElement('div')
    headerLeft.className = 'sp-stack-header-left'
    const headerDot = document.createElement('span')
    headerDot.className = 'sp-live-dot'
    this.#headerTitleEl = document.createElement('span')
    this.#headerTitleEl.className = 'sp-stack-title'
    this.#headerTitleEl.textContent = 'SQUAD'
    this.#headerCountEl = document.createElement('span')
    this.#headerCountEl.className = 'sp-count-pill'
    headerLeft.append(headerDot, this.#headerTitleEl, this.#headerCountEl)
    this.#headerBadgeEl = document.createElement('span')
    this.#headerBadgeEl.className = 'sp-mode-chip'
    this.#headerEl.append(headerLeft, this.#headerBadgeEl)

    // Row / Compact compact status capsule on left edge
    this.#rowMetaEl = document.createElement('div')
    this.#rowMetaEl.className = 'sp-row-meta'
    const metaTop = document.createElement('div')
    metaTop.className = 'sp-row-meta-top'
    const rowDot = document.createElement('span')
    rowDot.className = 'sp-live-dot'
    this.#rowCountEl = document.createElement('span')
    this.#rowCountEl.className = 'sp-row-count'
    metaTop.append(rowDot, this.#rowCountEl)
    this.#rowModeEl = document.createElement('span')
    this.#rowModeEl.className = 'sp-row-mode'
    this.#rowMetaEl.append(metaTop, this.#rowModeEl)

    // Members container
    this.#membersTrack = document.createElement('div')
    this.#membersTrack.className = 'sp-members'

    this.#dock.append(this.#headerEl, this.#rowMetaEl, this.#membersTrack)
    this.#dockAnchor.append(this.#toastEl, this.#dock)
    this.#stage.append(this.#dockAnchor)

    // Inline Self Status & Mood Popover
    this.#popover = document.createElement('div')
    this.#popover.className = 'sp-popover'
    this.#popover.setAttribute('role', 'dialog')
    this.#popover.setAttribute('aria-modal', 'false')

    const popHead = document.createElement('div')
    popHead.className = 'sp-pop-head'
    const popTitleWrap = document.createElement('div')
    popTitleWrap.className = 'sp-pop-title-wrap'
    const popDot = document.createElement('span')
    popDot.className = 'sp-pop-accent-dot'
    this.#popoverTitleEl = document.createElement('span')
    this.#popoverTitleEl.className = 'sp-pop-title'
    popTitleWrap.append(popDot, this.#popoverTitleEl)

    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'
    closeBtn.className = 'sp-pop-close'
    closeBtn.innerHTML = CLOSE_ICON_SVG
    closeBtn.addEventListener('click', (ev) => {
      ev.stopPropagation()
      this.setPopoverOpen(false)
    })
    popHead.append(popTitleWrap, closeBtn)

    this.#popoverMoodLabelEl = document.createElement('div')
    this.#popoverMoodLabelEl.className = 'sp-pop-section-label'

    const moodGrid = document.createElement('div')
    moodGrid.className = 'sp-mood-grid'
    for (const mood of MOOD_ORDER) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'sp-mood-chip'
      btn.dataset.mood = mood
      const vis = MOOD_VISUALS[mood]
      btn.style.setProperty('--mood-color', vis.color)
      btn.style.setProperty('--mood-tint', vis.bgTint)
      btn.style.setProperty('--mood-glow', vis.glow)

      const icon = document.createElement('span')
      icon.className = 'sp-mood-chip-icon'
      icon.innerHTML = moodIconSvg(mood)

      const label = document.createElement('span')
      label.className = 'sp-mood-chip-label'

      btn.append(icon, label)
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation()
        this.#commitSelfMood(mood)
      })
      this.#moodButtons.set(mood, btn)
      moodGrid.append(btn)
    }

    this.#popoverActivityLabelEl = document.createElement('div')
    this.#popoverActivityLabelEl.className = 'sp-pop-section-label'

    const inputWrap = document.createElement('div')
    inputWrap.className = 'sp-input-wrap'

    this.#activityInput = document.createElement('input')
    this.#activityInput.type = 'text'
    this.#activityInput.className = 'sp-activity-input'
    this.#activityInput.maxLength = MAX_ACTIVITY_BYTES
    this.#activityInput.autocomplete = 'off'
    this.#activityInput.spellcheck = false

    this.#activityClearBtn = document.createElement('button')
    this.#activityClearBtn.type = 'button'
    this.#activityClearBtn.className = 'sp-input-clear'
    this.#activityClearBtn.innerHTML = CLOSE_ICON_SVG
    this.#activityClearBtn.addEventListener('click', (ev) => {
      ev.stopPropagation()
      this.#activityInput.value = ''
      this.#commitSelfActivity('', true)
      this.#activityInput.focus()
    })

    this.#activityInput.addEventListener('input', () => {
      const clean = sanitizeShortText(this.#activityInput.value, MAX_ACTIVITY_BYTES)
      this.#commitSelfActivity(clean, false)
    })
    this.#activityInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault()
        const clean = sanitizeShortText(this.#activityInput.value, MAX_ACTIVITY_BYTES)
        this.#activityInput.value = clean
        this.#commitSelfActivity(clean, true)
        this.setPopoverOpen(false)
      } else if (ev.key === 'Escape') {
        ev.preventDefault()
        this.setPopoverOpen(false)
      }
    })
    this.#activityInput.addEventListener('blur', () => {
      const clean = sanitizeShortText(this.#activityInput.value, MAX_ACTIVITY_BYTES)
      if (clean !== this.#activityInput.value) {
        this.#activityInput.value = clean
      }
      this.#commitSelfActivity(clean, true)
    })

    inputWrap.append(this.#activityInput, this.#activityClearBtn)

    this.#quickChipsWrap = document.createElement('div')
    this.#quickChipsWrap.className = 'sp-quick-chips'
    for (let i = 0; i < 4; i++) {
      const chip = document.createElement('button')
      chip.type = 'button'
      chip.className = 'sp-quick-chip'
      chip.addEventListener('click', (ev) => {
        ev.stopPropagation()
        const txt = chip.dataset.value ?? ''
        this.#activityInput.value = txt
        this.#commitSelfActivity(txt, true)
      })
      this.#quickChipButtons.push(chip)
      this.#quickChipsWrap.append(chip)
    }

    this.#popover.append(
      popHead,
      this.#popoverMoodLabelEl,
      moodGrid,
      this.#popoverActivityLabelEl,
      inputWrap,
      this.#quickChipsWrap,
    )
    this.#stage.append(this.#popover)
    this.#host.append(this.#stage)

    // Dismiss popover on outside click or Escape
    this.#onDocPointerDown = (ev: PointerEvent) => {
      if (!this.#popoverOpen) return
      const target = ev.target as Node | null
      if (!target) return
      if (this.#popover.contains(target)) return
      const selfRef = this.#memberRefs.get('__self__')
      if (selfRef && selfRef.root.contains(target)) return
      this.setPopoverOpen(false)
    }
    this.#onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && this.#popoverOpen) {
        this.setPopoverOpen(false)
      }
    }
    this.#onWindowResize = () => {
      this.#applyFitScale()
      if (this.#popoverOpen) this.#positionPopover()
      this.#callbacks.onCatchRegionsNeeded()
    }

    document.addEventListener('pointerdown', this.#onDocPointerDown)
    window.addEventListener('keydown', this.#onKeyDown)
    window.addEventListener('resize', this.#onWindowResize)

    this.#resizeObserver = new ResizeObserver(() => {
      if (this.#disposed) return
      this.#applyFitScale()
      if (this.#popoverOpen) this.#positionPopover()
      this.#callbacks.onCatchRegionsNeeded()
    })
    this.#resizeObserver.observe(this.#dock)
    this.#resizeObserver.observe(this.#popover)

    this.#applyOptionsCss()
    this.#syncTexts()
    this.#syncPopoverState(true)
  }

  public isPopoverOpen(): boolean {
    return this.#popoverOpen
  }

  public setSuspended(suspended: boolean): void {
    this.#stage.classList.toggle('is-suspended', suspended)
  }

  public setOptions(opts: SquadOptions): void {
    const layoutChanged = opts.layout !== this.#opts.layout
    this.#opts = opts
    this.#applyOptionsCss()
    if (layoutChanged) {
      this.#lastStructureKey = ''
      this.#renderMembers()
    } else {
      this.#dock.classList.toggle('is-hide-activity', !opts.showActivity)
    }
    this.#applyFitScale()
    if (this.#popoverOpen) this.#positionPopover()
    this.#callbacks.onCatchRegionsNeeded()
  }

  public setTexts(texts: UiTexts): void {
    this.#texts = texts
    this.#syncTexts()
    this.#updateMembersContent()
  }

  public setSelfState(state: SelfPresenceState, syncInput = false): void {
    this.#selfState = { ...state }
    this.#syncPopoverState(syncInput)
  }

  public setSquad(members: MemberView[], modeBadge: RoomModeBadge): void {
    this.#members = members
    this.#modeBadge = modeBadge
    this.#renderMembers()
    this.#applyFitScale()
    if (this.#popoverOpen) this.#positionPopover()
    this.#callbacks.onCatchRegionsNeeded()
  }

  public setPopoverOpen(open: boolean): void {
    if (this.#popoverOpen === open) return
    this.#popoverOpen = open
    this.#popover.classList.toggle('is-open', open)
    const selfRef = this.#memberRefs.get('__self__')
    if (selfRef) {
      selfRef.root.classList.toggle('is-editing', open)
      selfRef.root.setAttribute('aria-expanded', open ? 'true' : 'false')
    }
    if (open) {
      this.#syncPopoverState(true)
      this.#positionPopover()
    }
    this.#callbacks.onCatchRegionsNeeded()
    // Re-sync after CSS transition settles
    window.setTimeout(() => {
      if (!this.#disposed) {
        if (this.#popoverOpen) this.#positionPopover()
        this.#callbacks.onCatchRegionsNeeded()
      }
    }, 200)
  }

  public triggerPokeEffect(memberId: string, toastMessage?: string): void {
    const ref = this.#memberRefs.get(memberId)
    if (ref) {
      if (ref.pokeTimer !== null) {
        window.clearTimeout(ref.pokeTimer)
        ref.pokeTimer = null
      }
      ref.avatarWrap.classList.remove('is-poked')
      // Force clean animation restart
      void ref.avatarWrap.offsetWidth
      ref.avatarWrap.classList.add('is-poked')
      ref.pokeTimer = window.setTimeout(() => {
        ref.pokeTimer = null
        ref.avatarWrap.classList.remove('is-poked')
      }, 950)
    }
    if (toastMessage) {
      this.showToast(toastMessage)
    }
  }

  public showToast(message: string, icon = '👋'): void {
    if (this.#toastTimer !== null) {
      window.clearTimeout(this.#toastTimer)
      this.#toastTimer = null
    }
    this.#toastIconEl.textContent = icon
    this.#toastTextEl.textContent = message
    this.#toastEl.classList.remove('is-visible')
    void this.#toastEl.offsetWidth
    this.#toastEl.classList.add('is-visible')
    this.#toastTimer = window.setTimeout(() => {
      this.#toastTimer = null
      this.#toastEl.classList.remove('is-visible')
    }, 2500)
  }

  public getCatchRects(): Rect[] {
    const vw = Math.max(0, window.innerWidth)
    const vh = Math.max(0, window.innerHeight)
    const rects: Rect[] = []

    const pushElement = (el: HTMLElement, pad: number) => {
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return
      const x0 = clamp(Math.floor(r.left - pad), 0, vw)
      const y0 = clamp(Math.floor(r.top - pad), 0, vh)
      const x1 = clamp(Math.ceil(r.right + pad), 0, vw)
      const y1 = clamp(Math.ceil(r.bottom + pad), 0, vh)
      const w = x1 - x0
      const h = y1 - y0
      if (w > 1 && h > 1) {
        rects.push({ x: x0, y: y0, w, h })
      }
    }

    pushElement(this.#dock, 4)
    if (this.#popoverOpen) {
      pushElement(this.#popover, 4)
    }
    return rects
  }

  public dispose(): void {
    this.#disposed = true
    if (this.#toastTimer !== null) {
      window.clearTimeout(this.#toastTimer)
      this.#toastTimer = null
    }
    for (const ref of this.#memberRefs.values()) {
      if (ref.pokeTimer !== null) {
        window.clearTimeout(ref.pokeTimer)
        ref.pokeTimer = null
      }
    }
    this.#memberRefs.clear()
    this.#resizeObserver.disconnect()
    document.removeEventListener('pointerdown', this.#onDocPointerDown)
    window.removeEventListener('keydown', this.#onKeyDown)
    window.removeEventListener('resize', this.#onWindowResize)
    this.#stage.remove()
  }

  #applyOptionsCss(): void {
    const o = this.#opts
    const root = this.#stage
    root.dataset.layout = o.layout
    this.#dock.dataset.layout = o.layout
    this.#dock.classList.toggle('is-frameless', o.surfaceOpacity <= 0.02)
    this.#dock.classList.toggle('is-hide-activity', !o.showActivity)

    const avatarScale = o.avatarSize / 44
    const popRadius = clamp(Math.round(o.cornerRadius * 0.86), 12, 26)
    const rimAlpha = clamp(o.surfaceOpacity * 0.22, 0, 0.2)
    const shadowAlpha = clamp(o.surfaceOpacity * 0.62, 0, 0.56)

    root.style.setProperty('--sp-avatar', `${o.avatarSize}px`)
    root.style.setProperty('--sp-scale-ref', avatarScale.toFixed(3))
    root.style.setProperty('--sp-radius', `${o.cornerRadius}px`)
    root.style.setProperty('--sp-pop-radius', `${popRadius}px`)
    root.style.setProperty('--sp-surface-alpha', o.surfaceOpacity.toFixed(3))
    root.style.setProperty('--sp-rim-alpha', rimAlpha.toFixed(3))
    root.style.setProperty('--sp-shadow-alpha', shadowAlpha.toFixed(3))
    root.style.setProperty('--sp-opacity', o.opacity.toFixed(3))

    root.style.setProperty('--sp-accent-grad', gradientToCss(o.accentGradient))
    root.style.setProperty('--sp-accent-conic', gradientToConicRingCss(o.accentGradient))
    root.style.setProperty('--sp-accent-c0', sampleGradientCss(o.accentGradient, 0, 1))
    root.style.setProperty('--sp-accent-c1', sampleGradientCss(o.accentGradient, 0.5, 1))
    root.style.setProperty('--sp-accent-c2', sampleGradientCss(o.accentGradient, 1, 1))
    root.style.setProperty('--sp-accent-glow', sampleGradientCss(o.accentGradient, 0.45, 0.42))
    root.style.setProperty('--sp-accent-soft', sampleGradientCss(o.accentGradient, 0.5, 0.16))
  }

  #syncTexts(): void {
    const t = this.#texts
    this.#popoverTitleEl.textContent = t.popoverTitle
    this.#popoverMoodLabelEl.textContent = t.moodLabel
    this.#popoverActivityLabelEl.textContent = t.activityLabel
    this.#activityInput.placeholder = t.activityPlaceholder
    this.#activityClearBtn.setAttribute('aria-label', t.activityClear)

    for (const [mood, btn] of this.#moodButtons) {
      const label = btn.querySelector('.sp-mood-chip-label')
      if (label) label.textContent = t.moods[mood]
    }
    for (let i = 0; i < this.#quickChipButtons.length; i++) {
      const chip = this.#quickChipButtons[i]!
      const val = t.quickActivities[i] ?? ''
      chip.textContent = val
      chip.dataset.value = val
      chip.style.display = val ? '' : 'none'
    }
    this.#updateHeaderMeta()
  }

  #syncPopoverState(syncInput: boolean): void {
    for (const [mood, btn] of this.#moodButtons) {
      const active = mood === this.#selfState.mood
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
    }
    if (syncInput && document.activeElement !== this.#activityInput) {
      this.#activityInput.value = this.#selfState.activity
    }
    const hasText = this.#selfState.activity.length > 0
    this.#activityClearBtn.classList.toggle('is-visible', hasText)
    for (const chip of this.#quickChipButtons) {
      chip.classList.toggle('is-active', chip.dataset.value === this.#selfState.activity)
    }
  }

  #commitSelfMood(mood: MoodId): void {
    if (this.#selfState.mood === mood) return
    this.#selfState = { ...this.#selfState, mood }
    this.#syncPopoverState(false)
    this.#callbacks.onSelfChange({ ...this.#selfState }, true)
  }

  #commitSelfActivity(activity: string, immediate: boolean): void {
    if (this.#selfState.activity === activity && !immediate) return
    this.#selfState = { ...this.#selfState, activity }
    this.#syncPopoverState(false)
    this.#callbacks.onSelfChange({ ...this.#selfState }, immediate)
  }

  #updateHeaderMeta(): void {
    const count = this.#members.length
    const modeLabel =
      this.#modeBadge === 'live'
        ? this.#texts.liveBadge
        : this.#modeBadge === 'preview'
          ? this.#texts.previewBadge
          : this.#modeBadge === 'paused'
            ? this.#texts.pausedBadge
            : this.#texts.soloBadge

    this.#dock.dataset.mode = this.#modeBadge
    this.#headerCountEl.textContent = String(count)
    this.#headerBadgeEl.textContent = modeLabel
    this.#rowCountEl.textContent = String(count)
    this.#rowModeEl.textContent = modeLabel
  }

  #renderMembers(): void {
    this.#updateHeaderMeta()
    const structureKey = `${this.#opts.layout}|${this.#members.map((m) => m.id).join(',')}`
    if (structureKey === this.#lastStructureKey) {
      this.#updateMembersContent()
      return
    }
    this.#lastStructureKey = structureKey

    for (const ref of this.#memberRefs.values()) {
      if (ref.pokeTimer !== null) {
        window.clearTimeout(ref.pokeTimer)
        ref.pokeTimer = null
      }
    }
    this.#memberRefs.clear()
    this.#membersTrack.replaceChildren()

    const hasFriends = this.#members.length > 1
    for (let i = 0; i < this.#members.length; i++) {
      const m = this.#members[i]!
      const ref = this.#createMemberElement(m)
      this.#memberRefs.set(m.id, ref)
      this.#membersTrack.append(ref.root)

      // Delicate separator between Self and Squad peers
      if (i === 0 && hasFriends) {
        const sep = document.createElement('div')
        sep.className = 'sp-divider'
        sep.setAttribute('aria-hidden', 'true')
        this.#membersTrack.append(sep)
      }
    }

    this.#updateMembersContent()
  }

  #createMemberElement(member: MemberView): MemberRefs {
    const isStack = this.#opts.layout === 'stack'
    const isCompact = this.#opts.layout === 'compact'

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = `sp-member ${member.isSelf ? 'is-self' : 'is-peer'}`
    btn.dataset.memberId = member.id

    // Avatar wrapper with luminous ring, portrait, status badge, hover affordance & poke burst
    const avatarWrap = document.createElement('div')
    avatarWrap.className = 'sp-avatar-wrap'

    const ringGlow = document.createElement('span')
    ringGlow.className = 'sp-ring-glow'
    ringGlow.setAttribute('aria-hidden', 'true')

    const ring = document.createElement('span')
    ring.className = 'sp-ring'
    ring.setAttribute('aria-hidden', 'true')

    const avatarCircle = document.createElement('div')
    avatarCircle.className = 'sp-avatar-circle'

    const monogram = document.createElement('span')
    monogram.className = 'sp-monogram'
    avatarCircle.append(monogram)

    const badge = document.createElement('span')
    badge.className = 'sp-status-badge'
    badge.setAttribute('aria-hidden', 'true')

    const hoverChip = document.createElement('span')
    hoverChip.className = `sp-hover-chip ${member.isSelf ? 'is-edit' : 'is-wave'}`
    hoverChip.setAttribute('aria-hidden', 'true')
    if (member.isSelf) {
      hoverChip.innerHTML = EDIT_ICON_SVG
    } else {
      hoverChip.textContent = '👋'
    }

    // Sparkle burst layer for wave/poke
    const burstEl = document.createElement('div')
    burstEl.className = 'sp-poke-burst'
    burstEl.setAttribute('aria-hidden', 'true')
    const burstRing = document.createElement('span')
    burstRing.className = 'sp-poke-ring'
    burstEl.append(burstRing)
    for (let s = 0; s < 6; s++) {
      const sp = document.createElement('span')
      sp.className = 'sp-sparkle'
      sp.style.setProperty('--spark-angle', `${s * 60 + 18}deg`)
      burstEl.append(sp)
    }

    avatarWrap.append(ringGlow, ring, avatarCircle, badge, hoverChip, burstEl)

    let nameEl: HTMLSpanElement
    let moodPillEl: HTMLSpanElement | null = null
    let activityEl: HTMLSpanElement | null = null
    let activityTextEl: HTMLSpanElement | null = null
    let tooltipEl: HTMLDivElement | null = null
    let waveBtnEl: HTMLSpanElement | null = null

    if (isStack) {
      const info = document.createElement('div')
      info.className = 'sp-stack-info'

      const topLine = document.createElement('div')
      topLine.className = 'sp-stack-topline'

      nameEl = document.createElement('span')
      nameEl.className = 'sp-name'

      moodPillEl = document.createElement('span')
      moodPillEl.className = 'sp-mood-pill'

      topLine.append(nameEl, moodPillEl)

      activityEl = document.createElement('span')
      activityEl.className = 'sp-activity'
      activityTextEl = document.createElement('span')
      activityTextEl.className = 'sp-activity-text'
      activityEl.append(activityTextEl)

      info.append(topLine, activityEl)

      waveBtnEl = document.createElement('span')
      waveBtnEl.className = member.isSelf ? 'sp-stack-action is-edit' : 'sp-stack-action is-wave'
      if (member.isSelf) {
        waveBtnEl.innerHTML = EDIT_ICON_SVG
      } else {
        waveBtnEl.textContent = '👋'
      }

      btn.append(avatarWrap, info, waveBtnEl)
    } else if (isCompact) {
      nameEl = document.createElement('span')
      nameEl.className = 'sp-tooltip-name'

      moodPillEl = document.createElement('span')
      moodPillEl.className = 'sp-tooltip-mood'

      activityEl = document.createElement('span')
      activityEl.className = 'sp-tooltip-activity'
      activityTextEl = activityEl

      tooltipEl = document.createElement('div')
      tooltipEl.className = 'sp-tooltip'
      const tipTop = document.createElement('div')
      tipTop.className = 'sp-tooltip-top'
      tipTop.append(nameEl, moodPillEl)
      tooltipEl.append(tipTop, activityEl)

      btn.append(avatarWrap, tooltipEl)
    } else {
      // 'row' layout
      const caption = document.createElement('div')
      caption.className = 'sp-row-caption'

      nameEl = document.createElement('span')
      nameEl.className = 'sp-name'

      activityEl = document.createElement('span')
      activityEl.className = 'sp-activity'
      const dot = document.createElement('span')
      dot.className = 'sp-activity-dot'
      activityTextEl = document.createElement('span')
      activityTextEl.className = 'sp-activity-text'
      activityEl.append(dot, activityTextEl)

      caption.append(nameEl, activityEl)
      btn.append(avatarWrap, caption)
    }

    btn.addEventListener('click', (ev) => {
      ev.stopPropagation()
      const current = this.#members.find((x) => x.id === member.id)
      if (!current) return
      if (current.isSelf) {
        this.setPopoverOpen(!this.#popoverOpen)
      } else {
        this.#callbacks.onWavePeer(current)
      }
    })

    return {
      root: btn,
      avatarWrap,
      avatarCircle,
      avatarImg: null,
      avatarUrl: undefined,
      monogram,
      badge,
      nameEl,
      moodPillEl,
      activityEl,
      activityTextEl,
      tooltipEl,
      waveBtnEl,
      burstEl,
      pokeTimer: null,
    }
  }

  #updateMembersContent(): void {
    for (const m of this.#members) {
      const ref = this.#memberRefs.get(m.id)
      if (!ref) continue

      const vis = MOOD_VISUALS[m.mood]
      const moodLabel = this.#texts.moods[m.mood]

      ref.root.dataset.mood = m.mood
      ref.root.classList.toggle('is-afk', m.mood === 'afk')
      ref.root.classList.toggle('is-editing', m.isSelf && this.#popoverOpen)
      ref.root.style.setProperty('--mood-color', vis.color)
      ref.root.style.setProperty('--mood-ring-end', vis.ringEnd)
      ref.root.style.setProperty('--mood-glow', vis.glow)
      ref.root.style.setProperty('--mood-tint', vis.bgTint)

      ref.root.setAttribute(
        'aria-label',
        m.isSelf ? this.#texts.editSelfAria : this.#texts.wavePeerAria(m.displayName),
      )
      if (m.isSelf) {
        ref.root.setAttribute('aria-expanded', this.#popoverOpen ? 'true' : 'false')
      }

      // Monogram fallback always stays fresh
      ref.monogram.textContent = extractInitials(m.handle || m.displayName)
      ref.monogram.style.background = buildMonogramGradient(m.color)

      // Real profile avatar (avatarUrl) with clean load fade-in & fallback on error
      if (ref.avatarUrl !== m.avatarUrl) {
        ref.avatarUrl = m.avatarUrl
        if (ref.avatarImg) {
          ref.avatarImg.remove()
          ref.avatarImg = null
        }
        if (m.avatarUrl) {
          const img = document.createElement('img')
          img.className = 'sp-avatar-img'
          img.alt = ''
          img.decoding = 'async'
          img.draggable = false
          img.referrerPolicy = 'no-referrer'
          img.addEventListener('load', () => {
            img.classList.add('is-loaded')
          })
          img.addEventListener('error', () => {
            if (ref.avatarImg === img) {
              img.remove()
              ref.avatarImg = null
            }
          })
          img.src = m.avatarUrl
          if (img.complete && img.naturalWidth > 0) {
            img.classList.add('is-loaded')
          }
          ref.avatarCircle.append(img)
          ref.avatarImg = img
        }
      }

      // Crisp SVG status icon badge
      if (ref.badge.dataset.moodIcon !== m.mood) {
        ref.badge.dataset.moodIcon = m.mood
        ref.badge.innerHTML = moodIconSvg(m.mood)
      }

      ref.nameEl.textContent = m.displayName
      if (ref.moodPillEl) {
        ref.moodPillEl.textContent = moodLabel
      }

      const captionText = m.activity.trim() || moodLabel
      if (ref.activityTextEl && ref.activityEl) {
        ref.activityTextEl.textContent = captionText
        ref.activityEl.classList.toggle('is-muted', m.activity.trim().length === 0)
      }

      if (ref.waveBtnEl && !m.isSelf) {
        ref.waveBtnEl.setAttribute('title', this.#texts.waveButtonLabel)
      }
    }
  }

  #applyFitScale(): void {
    // Temporarily reset transform to measure natural dock size accurately
    this.#dockAnchor.style.transform = ''
    const rect = this.#dock.getBoundingClientRect()
    if (rect.width < 2 || rect.height < 2) return
    const vw = Math.max(120, window.innerWidth)
    const vh = Math.max(100, window.innerHeight)
    const padX = 24
    const padY = 24
    const scaleX = (vw - padX) / rect.width
    const scaleY = (vh - padY) / rect.height
    const fit = Math.min(1, scaleX, scaleY)
    if (fit < 0.995) {
      this.#dockAnchor.style.transform = `scale(${Math.max(0.45, fit).toFixed(4)})`
    }
  }

  #positionPopover(): void {
    const dockRect = this.#dock.getBoundingClientRect()
    const selfRef = this.#memberRefs.get('__self__')
    const anchorRect = selfRef ? selfRef.root.getBoundingClientRect() : dockRect

    const popW = this.#popover.offsetWidth || 302
    const popH = this.#popover.offsetHeight || 236
    const vw = Math.max(300, window.innerWidth)
    const vh = Math.max(260, window.innerHeight)
    const margin = 12
    const gap = 12

    let left = 0
    let top = 0

    if (this.#opts.layout === 'stack') {
      // Open beside the vertical stack card (right preferred, flip left if tight)
      if (dockRect.right + gap + popW + margin <= vw) {
        left = dockRect.right + gap
      } else if (dockRect.left - gap - popW >= margin) {
        left = dockRect.left - gap - popW
      } else {
        left = clamp(dockRect.left + (dockRect.width - popW) * 0.5, margin, vw - popW - margin)
      }
      top = clamp(anchorRect.top - 8, margin, vh - popH - margin)
    } else {
      // Flush-left with the dock when possible for a crisp architectural vertical axis
      const flushLeft = dockRect.left
      left = clamp(flushLeft, margin, vw - popW - margin)
      if (dockRect.top - gap - popH >= margin) {
        top = dockRect.top - gap - popH
      } else if (dockRect.bottom + gap + popH + margin <= vh) {
        top = dockRect.bottom + gap
      } else {
        top = clamp(dockRect.top - gap - popH, margin, vh - popH - margin)
      }
    }

    this.#popover.style.left = `${Math.round(left)}px`
    this.#popover.style.top = `${Math.round(top)}px`
  }
}
