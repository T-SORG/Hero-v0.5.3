interface AmbientBackdropProps {
  variant: 'title' | 'castle' | 'map' | 'arena' | 'barracks';
}

const WIND_STREAKS = [
  { top: '14%', width: '42%', duration: '11s', delay: '-1s', opacity: 0.22 },
  { top: '34%', width: '55%', duration: '14s', delay: '-6s', opacity: 0.16 },
  { top: '58%', width: '38%', duration: '9.5s', delay: '-3.5s', opacity: 0.2 },
  { top: '76%', width: '48%', duration: '13s', delay: '-8.5s', opacity: 0.14 },
];

const WIND_MOTES = [
  { left: '8%', bottom: '12%', size: 5, duration: '7.5s', delay: '-0.5s' },
  { left: '19%', bottom: '24%', size: 6, duration: '9s', delay: '-3.2s' },
  { left: '33%', bottom: '10%', size: 4, duration: '6.8s', delay: '-1.8s' },
  { left: '47%', bottom: '18%', size: 5.5, duration: '8.4s', delay: '-5.1s' },
  { left: '61%', bottom: '8%', size: 5, duration: '7.2s', delay: '-2.6s' },
  { left: '74%', bottom: '22%', size: 6, duration: '9.6s', delay: '-6.4s' },
  { left: '86%', bottom: '14%', size: 4, duration: '6.5s', delay: '-4.0s' },
  { left: '92%', bottom: '28%', size: 5.5, duration: '8.8s', delay: '-2.1s' },
];

export function AmbientBackdrop({ variant }: AmbientBackdropProps) {
  const moteColor =
    variant === 'map'
      ? 'rgba(203, 213, 225, 0.72)'
      : variant === 'arena'
      ? 'rgba(251, 146, 60, 0.78)'
      : variant === 'title'
      ? 'rgba(253, 224, 71, 0.72)'
      : variant === 'barracks'
      ? 'rgba(56, 189, 248, 0.65)'
      : 'rgba(253, 230, 138, 0.68)';

  const windColor =
    variant === 'map'
      ? 'linear-gradient(90deg, transparent 0%, rgba(226,232,240,0.34) 45%, rgba(148,163,184,0.18) 70%, transparent 100%)'
      : variant === 'arena'
      ? 'linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.22) 50%, transparent 100%)'
      : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%)';

  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[6] gpu-strict"
    >
      {/* Sweeping Atmospheric Wind Ribbons (compositor-only, zero CSS blur filter raster cost) */}
      {WIND_STREAKS.map((streak, i) => (
        <div
          key={`wind-${i}`}
          className="animate-wind-gust absolute -left-[55%] h-[2px] rounded-full"
          style={{
            top: streak.top,
            width: streak.width,
            background: windColor,
            opacity: streak.opacity,
            animationDuration: streak.duration,
            animationDelay: streak.delay,
          }}
        />
      ))}

      {/* Soft Breeze Mist Veils */}
      <div
        className="animate-cloud-drift absolute -inset-x-1/4 top-0 h-1/2 opacity-20"
        style={{
          background:
            variant === 'map'
              ? 'radial-gradient(ellipse at 30% 40%, rgba(226,232,240,0.28), transparent 60%), radial-gradient(ellipse at 75% 30%, rgba(148,163,184,0.22), transparent 55%)'
              : 'radial-gradient(ellipse at 25% 35%, rgba(255,255,255,0.14), transparent 55%), radial-gradient(ellipse at 75% 45%, rgba(251,191,36,0.08), transparent 55%)',
        }}
      />

      {/* Rising Wind-Carried Embers / Pollen / Mist Motes (radial gradient replaces expensive animated box-shadow) */}
      {WIND_MOTES.map((mote, i) => (
        <span
          key={`mote-${i}`}
          className="animate-ember-float absolute rounded-full"
          style={{
            left: mote.left,
            bottom: mote.bottom,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            background: `radial-gradient(circle, ${moteColor} 0%, transparent 72%)`,
            animationDuration: mote.duration,
            animationDelay: mote.delay,
          }}
        />
      ))}
    </div>
  );
}
