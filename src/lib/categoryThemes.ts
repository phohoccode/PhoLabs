export interface CategoryTheme {
  gradient: string;
  glow: string;
}

const NAMED_CATEGORY_THEMES: Record<string, CategoryTheme> = {
  utilities: {
    gradient: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
    glow: 'rgba(255, 237, 213, 0.35)',
  },
  'photo-video': {
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    glow: 'rgba(254, 243, 199, 0.38)',
  },
  productivity: {
    gradient: 'linear-gradient(135deg, #60A5FA 0%, #2563EB 100%)',
    glow: 'rgba(219, 234, 254, 0.38)',
  },
  security: {
    gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    glow: 'rgba(209, 250, 229, 0.35)',
  },
  developer: {
    gradient: 'linear-gradient(135deg, #818CF8 0%, #4F46E5 100%)',
    glow: 'rgba(224, 231, 255, 0.36)',
  },
  system: {
    gradient: 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)',
    glow: 'rgba(255, 228, 230, 0.35)',
  },
};

const NAMED_PLATFORM_THEMES: Record<string, CategoryTheme> = {
  ios: {
    gradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
    glow: 'rgba(224, 242, 254, 0.38)',
  },
  macos: {
    gradient: 'linear-gradient(135deg, #64748B 0%, #334155 100%)',
    glow: 'rgba(226, 232, 240, 0.28)',
  },
  windows: {
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
    glow: 'rgba(219, 234, 254, 0.35)',
  },
  android: {
    gradient: 'linear-gradient(135deg, #4ADE80 0%, #16A34A 100%)',
    glow: 'rgba(220, 252, 231, 0.36)',
  },
  web: {
    gradient: 'linear-gradient(135deg, #2DD4BF 0%, #0D9488 100%)',
    glow: 'rgba(204, 251, 241, 0.35)',
  },
  cli: {
    gradient: 'linear-gradient(135deg, #A78BFA 0%, #6D28D9 100%)',
    glow: 'rgba(237, 233, 254, 0.35)',
  },
  lib: {
    gradient: 'linear-gradient(135deg, #F472B6 0%, #DB2777 100%)',
    glow: 'rgba(252, 231, 243, 0.35)',
  },
};

const FALLBACK_PALETTE: CategoryTheme[] = [
  { gradient: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)', glow: 'rgba(224, 242, 254, 0.35)' },
  { gradient: 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)', glow: 'rgba(255, 228, 230, 0.35)' },
  { gradient: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)', glow: 'rgba(254, 243, 199, 0.35)' },
  { gradient: 'linear-gradient(135deg, #34D399 0%, #059669 100%)', glow: 'rgba(209, 250, 229, 0.35)' },
  { gradient: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)', glow: 'rgba(237, 233, 254, 0.35)' },
  { gradient: 'linear-gradient(135deg, #2DD4BF 0%, #0F766E 100%)', glow: 'rgba(204, 251, 241, 0.35)' },
  { gradient: 'linear-gradient(135deg, #F97316 0%, #C2410C 100%)', glow: 'rgba(255, 237, 213, 0.35)' },
  { gradient: 'linear-gradient(135deg, #F472B6 0%, #BE185D 100%)', glow: 'rgba(252, 231, 243, 0.35)' },
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getCategoryTheme(slug: string): CategoryTheme {
  const key = slug.trim().toLowerCase();
  return NAMED_CATEGORY_THEMES[key] ?? FALLBACK_PALETTE[hashSlug(key) % FALLBACK_PALETTE.length];
}

export function getPlatformTheme(slug: string): CategoryTheme {
  const key = slug.trim().toLowerCase();
  return NAMED_PLATFORM_THEMES[key] ?? FALLBACK_PALETTE[(hashSlug(key) + 3) % FALLBACK_PALETTE.length];
}
