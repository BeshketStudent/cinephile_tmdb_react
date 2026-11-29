import { useEffect, useState } from 'react';
import { getImageUrl } from '../../services/movieService';

interface PosterArtworkProps {
  posterPath?: string | null;
  title: string;
  year?: string;
  badgeLabel?: string;
  size?: string;
  className?: string;
  imgClassName?: string;
  variant?: 'card' | 'detail';
  loading?: 'lazy' | 'eager';
}

interface CinemaPalette {
  bg: string;
  glowTop: string;
  glowBottom: string;
  accentText: string;
  rule: string;
}

const CINEMA_PALETTES: CinemaPalette[] = [
  {
    bg: 'from-[#0d1024] via-[#090b17] to-[#05060c]',
    glowTop: 'bg-indigo-500/30',
    glowBottom: 'bg-violet-500/20',
    accentText: 'text-indigo-300/90',
    rule: 'bg-indigo-400/40',
  },
  {
    bg: 'from-[#1f0c14] via-[#13080d] to-[#080507]',
    glowTop: 'bg-rose-500/28',
    glowBottom: 'bg-amber-500/18',
    accentText: 'text-rose-300/90',
    rule: 'bg-rose-400/40',
  },
  {
    bg: 'from-[#091c1a] via-[#071211] to-[#050909]',
    glowTop: 'bg-emerald-500/25',
    glowBottom: 'bg-teal-400/18',
    accentText: 'text-emerald-300/90',
    rule: 'bg-emerald-400/40',
  },
  {
    bg: 'from-[#1d1409] via-[#120d07] to-[#080605]',
    glowTop: 'bg-amber-500/26',
    glowBottom: 'bg-orange-500/18',
    accentText: 'text-amber-300/90',
    rule: 'bg-amber-400/40',
  },
  {
    bg: 'from-[#160e24] via-[#0e0918] to-[#07050b]',
    glowTop: 'bg-purple-500/28',
    glowBottom: 'bg-indigo-400/20',
    accentText: 'text-purple-300/90',
    rule: 'bg-purple-400/40',
  },
  {
    bg: 'from-[#0d1724] via-[#091018] to-[#05080d]',
    glowTop: 'bg-sky-500/25',
    glowBottom: 'bg-indigo-500/20',
    accentText: 'text-sky-300/90',
    rule: 'bg-sky-400/40',
  },
];

export function getCinemaPalette(seed: string): CinemaPalette {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return CINEMA_PALETTES[Math.abs(hash) % CINEMA_PALETTES.length];
}

export default function PosterArtwork({
  posterPath,
  title,
  year,
  badgeLabel,
  size = 'w500',
  className = '',
  imgClassName = 'w-full h-full object-cover',
  variant = 'card',
  loading,
}: PosterArtworkProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [posterPath]);

  const hasValidImage = Boolean(posterPath) && !imgError;

  if (hasValidImage) {
    return (
      <img
        src={getImageUrl(posterPath!, size)}
        alt={title}
        className={imgClassName}
        referrerPolicy="no-referrer"
        loading={loading}
        onError={() => setImgError(true)}
      />
    );
  }

  const palette = getCinemaPalette(title || 'Cinéphile');
  const isDetail = variant === 'detail';
  const displayYear = year && year.trim() ? year : 'TBA';
  const displayLabel = badgeLabel || 'Archive';
  const initials = (title || '?')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || '')
    .join('') || 'C';

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br ${palette.bg} select-none ${className}`}
    >
      {/* Atmospheric cinema lighting */}
      <div
        className={`pointer-events-none absolute -top-10 -right-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full blur-3xl ${palette.glowTop}`}
      />
      <div
        className={`pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 sm:w-44 sm:h-44 rounded-full blur-3xl ${palette.glowBottom}`}
      />

      {/* Minimalist aperture / cinema ring graphic */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 300"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.14]"
        fill="none"
      >
        <circle cx="100" cy="138" r="68" stroke="white" strokeWidth="0.8" />
        <circle cx="100" cy="138" r="46" stroke="white" strokeWidth="0.6" strokeDasharray="3 5" />
        <line x1="100" y1="54" x2="100" y2="70" stroke="white" strokeWidth="0.8" />
        <line x1="100" y1="206" x2="100" y2="222" stroke="white" strokeWidth="0.8" />
        <line x1="16" y1="138" x2="32" y2="138" stroke="white" strokeWidth="0.8" />
        <line x1="168" y1="138" x2="184" y2="138" stroke="white" strokeWidth="0.8" />
      </svg>

      {/* Editorial poster inner frame */}
      <div
        className={`absolute z-10 flex flex-col justify-between border border-white/[0.14] ${
          isDetail ? 'inset-3.5 p-5 rounded-2xl' : 'inset-2 p-2.5 sm:p-3 rounded-xl'
        }`}
      >
        {/* Top editorial meta row */}
        <div className="flex items-center justify-between gap-1.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em]">
          <span className={`truncate ${palette.accentText}`}>{displayLabel}</span>
          <span className="text-white/70 tabular-nums shrink-0">{displayYear}</span>
        </div>

        {/* Center typographic centerpiece */}
        <div className="my-auto py-1 flex flex-col items-center text-center">
          <div
            className={`font-display font-bold tracking-tighter text-white/[0.14] leading-none mb-2 ${
              isDetail ? 'text-6xl sm:text-7xl' : 'text-3xl sm:text-5xl'
            }`}
            aria-hidden="true"
          >
            {initials}
          </div>
          <div className={`w-7 h-[1.5px] rounded-full mb-2.5 ${palette.rule}`} />
          <p
            className={`font-display font-bold text-white tracking-tight leading-[1.15] line-clamp-3 [text-wrap:balance] ${
              isDetail ? 'text-xl sm:text-2xl px-2' : 'text-xs sm:text-sm px-0.5'
            }`}
          >
            {title}
          </p>
        </div>

        {/* Quiet bottom colophon */}
        <div
          className={`flex items-center justify-center gap-2 ${
            isDetail ? 'pt-2.5 border-t border-white/10' : 'pb-5 sm:pb-0'
          }`}
        >
          <span className="text-[8px] sm:text-[9px] font-semibold uppercase tracking-[0.2em] text-white/60">
            No Official Poster
          </span>
        </div>
      </div>
    </div>
  );
}
