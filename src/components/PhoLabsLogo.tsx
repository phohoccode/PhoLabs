interface PhoLabsLogoProps {
  className?: string;
}

/**
 * PhoLabs brand mark matching the PWA & favicon icon.
 */
export function PhoLabsLogo({ className = 'w-7 h-7 rounded-lg' }: PhoLabsLogoProps) {
  return (
    <img
      src="/icons/icon-192.png"
      alt="PhoLabs"
      className={`${className} object-cover shrink-0 select-none`}
    />
  );
}
