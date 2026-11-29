import React from 'react';
import { Star, Film } from 'lucide-react';
import { motion } from 'motion/react';
import { Movie } from '../types';
import { getImageUrl, getMediaBadgeLabel } from '../services/movieService';

interface MovieCardProps {
  movie: Movie;
  onClick: (movie: Movie) => void;
  fullWidth?: boolean;
  showMediaType?: boolean;
  key?: React.Key;
}

export default function MovieCard({ movie, onClick, fullWidth = false, showMediaType = false }: MovieCardProps) {
  const year = movie.release_date ? movie.release_date.split('-')[0] : 'TBA';
  const typeTag = showMediaType ? getMediaBadgeLabel(movie) : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5 }}
      className={`relative ${fullWidth ? 'w-full' : 'flex-none w-36 sm:w-44 md:w-52'} cursor-pointer group`}
      onClick={() => onClick(movie)}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl glass-card shadow-lg transition-all duration-500 group-hover:border-white/30">
        {movie.poster_path ? (
          <img
            src={getImageUrl(movie.poster_path, 'w500')}
            alt={movie.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                 e.currentTarget.nextElementSibling.classList.remove('hidden');
              }
            }}
          />
        ) : null}
        
        {/* Fallback for missing poster */}
        <div className={`absolute inset-0 flex flex-col items-center justify-center bg-white/5 border border-white/15 ${movie.poster_path ? 'hidden' : ''} transition-transform duration-500 group-hover:scale-105`}>
          <Film className="w-10 h-10 text-white/40 mb-2" />
          <span className="text-xs text-white/75 text-center px-4 font-medium leading-tight">{movie.title}</span>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300" />
        
        <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 translate-y-0 opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 transition-all duration-300">
          {movie.vote_average > 0 && movie.vote_count !== 0 ? (
            <div className="flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5 text-indigo-400 fill-indigo-400" />
              <span className="text-xs font-bold text-white">{movie.vote_average.toFixed(1)}</span>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-white/80">No ratings</span>
          )}
        </div>
      </div>
      <div className="mt-3">
        <h4 className="font-medium text-sm text-white/95 truncate group-hover:text-indigo-300 transition-colors">
          {movie.title}
        </h4>
        <p className="text-xs text-white/70 mt-0.5 truncate">
          {year}
          {typeTag ? ` • ${typeTag}` : ''}
        </p>
      </div>
    </motion.div>
  );
}

