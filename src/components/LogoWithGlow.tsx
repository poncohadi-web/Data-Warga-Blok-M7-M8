interface LogoWithGlowProps {
  className?: string;
}

export function LogoWithGlow({ className = 'h-10' }: LogoWithGlowProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center aspect-[559/510] w-auto shrink-0 ${className}`}
    >
      {/* Soft radiating yellow outline halo */}
      <span
        aria-hidden="true"
        className="logo-mask logo-glow-halo pointer-events-none absolute inset-0"
      >
        <span className="logo-glow-beam" />
      </span>

      {/* Crisp transparent dark base logo */}
      <img
        src="/assets/logo-ngopi-transparent.png"
        alt="Logo Group Ngopi Tujuh/Delapan GPR"
        referrerPolicy="no-referrer"
        className="relative z-10 w-full h-full object-contain select-none"
      />

      {/* Sharp moving yellow sheen gliding directly over the outline strokes */}
      <span
        aria-hidden="true"
        className="logo-mask pointer-events-none absolute inset-0 z-20"
      >
        <span className="logo-glow-beam" />
      </span>
    </span>
  );
}
