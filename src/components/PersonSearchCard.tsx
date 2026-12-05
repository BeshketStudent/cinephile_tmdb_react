import React, { useState } from 'react';
import { PersonSearchResult } from '../types';
import { getImageUrl } from '../services/movieService';
import { getCinemaPalette } from './ui/PosterArtwork';

interface PersonSearchCardProps {
  person: PersonSearchResult;
  onClick: (person: { id: number; name: string; profile_path?: string | null }) => void;
  key?: React.Key;
}

export default function PersonSearchCard({ person, onClick }: PersonSearchCardProps) {
  const [imgError, setImgError] = useState(false);
  const palette = getCinemaPalette(person.name);
  const initials =
    person.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || '?';

  const hasPhoto = Boolean(person.profile_path) && !imgError;

  return (
    <button
      type="button"
      onClick={() =>
        onClick({
          id: person.id,
          name: person.name,
          profile_path: person.profile_path,
        })
      }
      className="flex items-center gap-3.5 p-3 rounded-2xl glass-card hover:bg-white/[0.08] hover:border-indigo-400/50 transition-all text-left group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
    >
      <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden border border-white/15 shrink-0 relative">
        {hasPhoto ? (
          <img
            src={getImageUrl(person.profile_path!, 'w185')}
            alt={person.name}
            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${palette.bg} flex items-center justify-center relative`}
          >
            <span className={`font-display text-lg font-bold tracking-tight ${palette.accentText}`}>
              {initials}
            </span>
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="text-sm sm:text-[15px] font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
          {person.name}
        </h3>
        <p className="text-xs font-medium text-indigo-300/90 truncate">
          {person.known_for_department}
        </p>
        {person.known_for.length > 0 && (
          <p className="text-xs text-slate-300 truncate">
            {person.known_for.join(' · ')}
          </p>
        )}
      </div>
    </button>
  );
}
