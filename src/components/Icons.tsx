const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const SoundOnIcon = () => (
  <svg {...base}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" />
    <path d="M16.5 8.5a5 5 0 0 1 0 7" />
    <path d="M19 6a8.5 8.5 0 0 1 0 12" />
  </svg>
)

export const SoundOffIcon = () => (
  <svg {...base}>
    <path d="M4 9v6h4l5 4V5L8 9H4z" />
    <path d="M17 9l5 6M22 9l-5 6" />
  </svg>
)

export const FullscreenIcon = () => (
  <svg {...base}>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </svg>
)

export const SettingsIcon = () => (
  <svg {...base}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </svg>
)

export const CloseIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const ArrowRightIcon = () => (
  <svg {...base} width={20} height={20}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
)

export const ChevronUpIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M6 15l6-6 6 6" />
  </svg>
)

export const ChevronDownIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M6 9l6 6 6-6" />
  </svg>
)

export const PauseIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M9 6v12M15 6v12" />
  </svg>
)

export const PlayIcon = () => (
  <svg {...base} width={18} height={18}>
    <path d="M8 5.5v13l10-6.5-10-6.5z" />
  </svg>
)
