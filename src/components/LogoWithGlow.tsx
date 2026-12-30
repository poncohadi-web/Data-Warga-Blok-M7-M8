interface LogoWithGlowProps {
  className?: string;
  showYellowEffect?: boolean;
  showLightEffect?: boolean;
}

export function LogoWithGlow({
  className = 'h-10',
  showYellowEffect = true,
  showLightEffect = true,
}: LogoWithGlowProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center aspect-[559/510] w-auto shrink-0 ${className}`}
    >
      {showYellowEffect && showLightEffect && (
        /* Soft breathing warm light aura behind the logo */
        <span
          aria-hidden="true"
          className="logo-ambient-light pointer-events-none absolute -inset-[18%] rounded-full"
        />
      )}

      {showYellowEffect && (
        /* Soft moving bright yellow glow aura behind the black outline */
        <span
          aria-hidden="true"
          className="logo-mask logo-glow-halo pointer-events-none absolute inset-0"
        >
          <span className="logo-glow-beam" />
        </span>
      )}

      {/* Crisp transparent black base logo with smooth feathered white outline */}
      <img
        src="/assets/logo-ngopi-transparent.png"
        alt="Logo Group Ngopi Tujuh/Delapan GPR"
        referrerPolicy="no-referrer"
        className={`relative z-10 w-full h-full object-contain select-none ${
          showYellowEffect ? 'logo-black-base' : 'logo-black-base-white-only'
        }`}
      />

      {showYellowEffect && (
        /* Sharp moving bright yellow sweep gliding directly over the outline strokes */
        <span
          aria-hidden="true"
          className="logo-mask pointer-events-none absolute inset-0 z-20"
        >
          <span className="logo-glow-beam" />
        </span>
      )}

      {showLightEffect && (
        /* Diagonal glossy light sweep across the logo strokes */
        <span
          aria-hidden="true"
          className="logo-mask pointer-events-none absolute inset-0 z-30"
        >
          <span
            className={showYellowEffect ? 'logo-light-sheen' : 'logo-light-sheen-white'}
          />
        </span>
      )}
    </span>
  );
}
