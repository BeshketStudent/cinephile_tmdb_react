import React from 'react';
import { Star } from 'lucide-react';
import { motion } from 'motion/react';
import { Movie } from '../types';
import { getMediaBadgeLabel } from '../services/movieService';
import PosterArtwork from './ui/PosterArtwork';

interface MovieCardProps {
  movie: Movie;
  onClick: (movie: Movie) => void;
  fullWidth?: boolean;
  showMediaType?: boolean;
  key?: React.Key;
}

export default function MovieCard({ movie, onClick, fullWidth = false, showMediaType = false }: MovieCardProps) {
  const year = movie.release_date ? movie.release_date.split('-')[0] : 'TBA';
  const badgeLabel = getMediaBadgeLabel(movie);
  const typeTag = showMediaType ? badgeLabel : null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5 }}
      className={`relative ${fullWidth ? 'w-full' : 'flex-none w-36 sm:w-44 md:w-52'} cursor-pointer group`}
      onClick={() => onClick(movie)}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl glass-card shadow-lg transition-all duration-500 group-hover:border-white/30">
        <PosterArtwork
          posterPath={movie.poster_path}
          title={movie.title}
          year={year}
          badgeLabel={badgeLabel}
          size="w500"
          className="transition-transform duration-500 group-hover:scale-105"
          imgClassName="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300" />

        <div className="pointer-events-none absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 translate-y-0 opacity-100 sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 transition-all duration-300">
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
