import { defineAddon, section, setting } from '@mywallpaper/sdk'

const empty = { type: 'object', properties: {}, additionalProperties: false }

export default defineAddon({
  id: 'rayandu924/squad-presence',
  madeWithAi: true,
  systems: ['windows', 'linux'],
  places: ['layer', 'desktop', 'slot', 'overlay'],
  pointer: 'take',
  access: { switches: [] },
  storageSchema: 2,
  room: {
    schemaVersion: 1,
    maxPeers: 6,
    channels: {
      presence: {
        mode: 'state',
        rateHz: 1,
        fields: {
          mood: {
            type: 'enum',
            values: ['online', 'focus', 'gaming', 'listening', 'chill', 'afk'],
          },
          activity: {
            type: 'shortText',
            maxBytes: 48,
          },
        },
      },
      poke: {
        mode: 'pulse',
        rateHz: 2,
        fields: {
          target: {
            type: 'shortText',
            maxBytes: 48,
          },
          kind: {
            type: 'enum',
            values: ['wave', 'spark', 'cheer'],
          },
        },
      },
    },
  },
  commands: {
    'mood.cycle': { input: empty, output: empty, example: {}, action: 'cmdCycleMood' },
    'poke.squad': { input: empty, output: empty, example: {}, action: 'cmdWaveSquad' },
  },
  settings: {
    layoutSection: section('layoutSection'),
    layout: setting.list({
      label: 'layout',
      description: 'layout.about',
      options: ['row', 'stack', 'compact'],
      default: 'row',
    }),
    avatarSize: setting.number({
      label: 'avatarSize',
      description: 'avatarSize.about',
      min: 32,
      max: 64,
      step: 4,
      integer: true,
      default: 44,
    }),
    showActivity: setting.boolean({
      label: 'showActivity',
      description: 'showActivity.about',
      default: true,
    }),
    soloPreview: setting.boolean({
      label: 'soloPreview',
      description: 'soloPreview.about',
      default: true,
    }),

    appearanceSection: section('appearanceSection'),
    accentGradient: setting.gradient({
      label: 'accentGradient',
      description: 'accentGradient.about',
      default: {
        kind: 'linear',
        angle: 135,
        stops: [
          { at: 0, color: '#6ee7f9' },
          { at: 0.5, color: '#818cf8' },
          { at: 1, color: '#f472b6' },
        ],
      },
    }),
    surfaceOpacity: setting.number({
      label: 'surfaceOpacity',
      description: 'surfaceOpacity.about',
      min: 0,
      max: 0.95,
      step: 0.05,
      default: 0.75,
    }),
    cornerRadius: setting.number({
      label: 'cornerRadius',
      description: 'cornerRadius.about',
      min: 8,
      max: 36,
      step: 2,
      integer: true,
      default: 22,
    }),
    opacity: setting.number({
      label: 'opacity',
      description: 'opacity.about',
      min: 0.2,
      max: 1,
      step: 0.05,
      default: 0.95,
    }),
  },
})
