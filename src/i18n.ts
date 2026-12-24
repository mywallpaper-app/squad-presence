import type { MoodId } from './types.ts'

export interface UiTexts {
  readonly selfLabel: string
  readonly liveBadge: string
  readonly previewBadge: string
  readonly soloBadge: string
  readonly pausedBadge: string
  readonly popoverTitle: string
  readonly moodLabel: string
  readonly activityLabel: string
  readonly activityPlaceholder: string
  readonly activityClear: string
  readonly editSelfAria: string
  readonly wavePeerAria: (handle: string) => string
  readonly waveButtonLabel: string
  readonly wavedAtToast: (handle: string) => string
  readonly wavedBackToast: (handle: string) => string
  readonly waveSquadToast: (count: number) => string
  readonly soloWaveHint: string
  readonly moods: Readonly<Record<MoodId, string>>
  readonly quickActivities: readonly string[]
  readonly defaultSelfActivity: string
  readonly previewActivities: {
    readonly chloe: string
    readonly kenji: string
    readonly maya: string
  }
}

export const TEXT_BY_LANG: { en: UiTexts } & Record<string, UiTexts> = {
  en: {
    selfLabel: 'You',
    liveBadge: 'LIVE',
    previewBadge: 'PREVIEW',
    soloBadge: 'SOLO',
    pausedBadge: 'PAUSED',
    popoverTitle: 'Your status',
    moodLabel: 'Mood',
    activityLabel: 'Activity',
    activityPlaceholder: 'What are you up to?',
    activityClear: 'Clear activity',
    editSelfAria: 'Edit your status and mood',
    wavePeerAria: (handle: string) => `Wave at ${handle}`,
    waveButtonLabel: 'Wave',
    wavedAtToast: (handle: string) => `Waved at ${handle}`,
    wavedBackToast: (handle: string) => `${handle} waved at you!`,
    waveSquadToast: (count: number) =>
      count === 1 ? 'Waved at 1 friend' : `Waved at ${count} friends`,
    soloWaveHint: 'No friends connected yet',
    moods: {
      online: 'Online',
      focus: 'Focus',
      gaming: 'Gaming',
      listening: 'Listening',
      chill: 'Chill',
      afk: 'AFK',
    },
    quickActivities: ['Ranked LoL', 'Editing', 'Lo-Fi Beats', 'Chilling'],
    defaultSelfActivity: 'Editing shaders',
    previewActivities: {
      chloe: 'Ranked LoL',
      kenji: 'Editing',
      maya: 'Lo-Fi Beats',
    },
  },
  fr: {
    selfLabel: 'Moi',
    liveBadge: 'EN DIRECT',
    previewBadge: 'APERÇU',
    soloBadge: 'SOLO',
    pausedBadge: 'PAUSE',
    popoverTitle: 'Ton statut',
    moodLabel: 'Humeur',
    activityLabel: 'Activité',
    activityPlaceholder: 'Tu fais quoi ?',
    activityClear: 'Effacer l’activité',
    editSelfAria: 'Modifier ton statut et ton humeur',
    wavePeerAria: (handle: string) => `Faire coucou à ${handle}`,
    waveButtonLabel: 'Coucou',
    wavedAtToast: (handle: string) => `Coucou envoyé à ${handle}`,
    wavedBackToast: (handle: string) => `${handle} te fait coucou !`,
    waveSquadToast: (count: number) =>
      count === 1 ? 'Coucou envoyé à 1 ami' : `Coucou envoyé à ${count} amis`,
    soloWaveHint: 'Aucun ami connecté',
    moods: {
      online: 'En ligne',
      focus: 'Focus',
      gaming: 'En jeu',
      listening: 'Écoute',
      chill: 'Détente',
      afk: 'Absent',
    },
    quickActivities: ['Ranked LoL', 'Montage', 'Lo-Fi Beats', 'Détente'],
    defaultSelfActivity: 'Design V3',
    previewActivities: {
      chloe: 'Ranked LoL',
      kenji: 'Montage vidéo',
      maya: 'Lo-Fi Beats',
    },
  },
}
