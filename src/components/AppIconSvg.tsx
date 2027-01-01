interface AppIconSvgProps {
  name: string;
  slug: string;
  iconUrl?: string;
  accentGradient?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function AppIconSvg({
  name,
  slug,
  iconUrl = '',
  accentGradient = '',
  size = 'md',
}: AppIconSvgProps) {
  const boxClass =
    size === 'lg'
      ? 'w-[80px] h-[80px] sm:w-[88px] sm:h-[88px]'
      : size === 'sm'
        ? 'w-11 h-11'
        : 'w-14 h-14 sm:w-[60px] sm:h-[60px]';

  const svgClass = size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-5 h-5' : 'w-7 h-7';
  const textClass = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-xs' : 'text-lg';

  const defaultGradient =
    accentGradient.trim() ||
    (slug === 'iclipvault'
      ? 'linear-gradient(145deg, #0A84FF 0%, #0055D4 100%)'
      : slug === 'iswipeclean'
        ? 'linear-gradient(145deg, #FF375F 0%, #AF52DE 55%, #5E5CE6 100%)'
        : slug === 'idocshield'
          ? 'linear-gradient(145deg, #30D158 0%, #0F766E 100%)'
          : 'linear-gradient(145deg, #0071E3 0%, #2997FF 100%)');

  if (iconUrl) {
    return (
      <img
        src={iconUrl}
        alt={name}
        className={`app-squircle ${boxClass} object-cover shrink-0`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`app-squircle ${boxClass} flex items-center justify-center text-white shrink-0 select-none`}
      style={{ background: defaultGradient }}
      aria-hidden="true"
    >
      {slug === 'iclipvault' ? (
        <svg className={svgClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="2" width="8" height="4" rx="1.2" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="M9 12h6" />
          <path d="M9 16h4" />
        </svg>
      ) : slug === 'iswipeclean' ? (
        <svg className={svgClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="14" height="14" rx="3" />
          <path d="M17 9h2a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2" />
          <path d="M7.5 14.5l2.5-2.5 2 2 2-2" />
        </svg>
      ) : slug === 'idocshield' ? (
        <svg className={svgClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      ) : (
        <span className={`font-bold tight ${textClass}`}>{name.slice(0, 2).toUpperCase()}</span>
      )}
    </div>
  );
}
