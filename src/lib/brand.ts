// GDGoC Branding Guide のカラーパレット
export const CORE = {
  blue: '#4285f4',
  green: '#34a853',
  yellow: '#f9ab00',
  red: '#ea4335',
} as const

export const HALFTONE = {
  blue: '#57caff',
  green: '#5cdb6d',
  yellow: '#ffd427',
  red: '#ff7daf',
} as const

export const PASTEL = {
  blue: '#c3ecf6',
  green: '#ccf6c5',
  yellow: '#ffe7a5',
  red: '#f8d8d8',
} as const

export type ThemeName = keyof typeof CORE

export const THEME_NAMES: ThemeName[] = ['blue', 'green', 'yellow', 'red']

export const THEME_LABEL: Record<ThemeName, string> = {
  blue: 'Blue',
  green: 'Green',
  yellow: 'Yellow',
  red: 'Red',
}

export function themeVars(theme: ThemeName): Record<string, string> {
  return {
    '--theme-core': CORE[theme],
    '--theme-halftone': HALFTONE[theme],
    '--theme-pastel': PASTEL[theme],
  }
}

// チームごとのアクセント色（Google の4色を順番に）
const TEAM_COLORS = [CORE.blue, CORE.red, CORE.yellow, CORE.green]

export function teamColor(index: number): string {
  return TEAM_COLORS[((index % TEAM_COLORS.length) + TEAM_COLORS.length) % TEAM_COLORS.length]
}

export const CONFETTI_COLORS = [...Object.values(CORE), ...Object.values(HALFTONE)]
