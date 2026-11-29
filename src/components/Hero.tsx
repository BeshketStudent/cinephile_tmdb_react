import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Movie } from '../types';
import { getImageUrl, getMediaBadgeLabel, movieService } from '../services/movieService';
import { getCinemaPalette } from './ui/PosterArtwork';

interface HeroProps {
  movie: Movie;
  onDetails: (movie: Movie) => void;
}

export default function Hero({ movie, onDetails }: HeroProps) {
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [loadingTrailer, setLoadingTrailer] = useState(true);
  const [showTrailer, setShowTrailer] = useState(false);

  const mediaType = movie.media_type || 'movie';
  const badgeLabel = getMediaBadgeLabel(movie);

  useEffect(() => {
    let active = true;
    setLoadingTrailer(true);
    setTrailerKey(null);
    setShowTrailer(false);

    movieService
      .getMediaVideos(movie.id, mediaType)
      .then((videosData) => {
        if (!active) return;
        const trailerVideo = (videosData.results || []).find(
          (v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
        );
        if (trailerVideo) {
          setTrailerKey(trailerVideo.key);
        }
      })
      .catch((err) => {
        console.error('Error fetching hero trailer:', err);
      })
      .finally(() => {
        if (active) setLoadingTrailer(false);
      });

    return () => {
      active = false;
    };
  }, [movie.id, mediaType]);

  useEffect(() => {
    if (!showTrailer) return;

    const prevDocOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTrailer(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevDocOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showTrailer]);

  return (
    <>
      <section className="relative min-h-[76vh] sm:min-h-[82vh] h-auto w-full overflow-hidden flex items-end pb-14 sm:pb-24 px-4 sm:px-6 lg:px-12 pt-36 sm:pt-40">
        {/* Background Image with Contrast Scrim */}
        <div className="absolute inset-0 z-0">
          {movie.backdrop_path ? (
            <img
              src={getImageUrl(movie.backdrop_path)}
              alt={movie.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className={`relative w-full h-full bg-gradient-to-br ${getCinemaPalette(movie.title).bg}`}>
              <div
                className={`pointer-events-none absolute -top-24 right-1/4 w-[38rem] h-[38rem] rounded-full blur-[130px] ${getCinemaPalette(movie.title).glowTop}`}
              />
              <div
                className={`pointer-events-none absolute bottom-0 left-1/4 w-[30rem] h-[30rem] rounded-full blur-[130px] ${getCinemaPalette(movie.title).glowBottom}`}
              />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-black/65 sm:via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/50 sm:via-black/20 to-black/30" />
        </div>

        <div className="relative z-10 w-full max-w-2xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-4 sm:mb-6">
              <span className="px-2.5 py-1 text-[11px] bg-indigo-600 rounded text-white font-bold uppercase tracking-[0.18em]">
                Trending
              </span>
              <span className="px-2.5 py-1 text-[11px] bg-white/10 border border-white/20 rounded text-white/90 font-semibold uppercase tracking-[0.14em]">
                {badgeLabel}
              </span>
              <span className="text-white/85 text-xs sm:text-sm font-medium tracking-wide">
                {movie.vote_average > 0 && movie.vote_count !== 0
                  ? `${movie.vote_average.toFixed(1)} Rating`
                  : 'No ratings'}{' '}
                &bull; {movie.release_date ? movie.release_date.split('-')[0] : 'TBA'}
              </span>
            </div>

            <h1 className="mb-4 sm:mb-6 text-4xl sm:text-6xl md:text-8xl font-bold tracking-tighter text-white font-display text-shadow leading-[1.05] sm:leading-[0.92]">
              {movie.title}
            </h1>

            <p className="mb-7 sm:mb-10 text-sm sm:text-base leading-relaxed text-white/80 font-medium max-w-lg line-clamp-4 sm:line-clamp-none">
              {movie.overview}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4">
              <motion.button
                type="button"
                onClick={() => {
                  if (trailerKey) {
                    setShowTrailer(true);
                  }
                }}
                disabled={!trailerKey && !loadingTrailer}
                whileHover={trailerKey ? { scale: 1.05 } : undefined}
                whileTap={trailerKey ? { scale: 0.95 } : undefined}
                className="inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3.5 bg-white text-black font-semibold rounded-xl hover:bg-white/90 transition-colors shadow-xl shadow-white/5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{loadingTrailer ? 'Loading Trailer...' : trailerKey ? 'Watch Trailer' : 'No Trailer'}</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={() => onDetails(movie)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="inline-flex items-center justify-center px-6 sm:px-8 py-3.5 bg-white/15 backdrop-blur-md text-white font-semibold rounded-xl border border-white/25 hover:bg-white/25 transition-colors cursor-pointer"
              >
                View Details
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      <AnimatePresence>
        {showTrailer && trailerKey && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowTrailer(false)}
            className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 md:p-10 cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl flex flex-col gap-3 cursor-default"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/60 truncate pr-4">
                  {movie.title} &bull; Official Trailer
                </span>
                <button
                  type="button"
                  onClick={() => setShowTrailer(false)}
                  aria-label="Close trailer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer shrink-0"
                >
                  <span>Close</span>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                <iframe
                  src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1`}
                  title={`${movie.title} Trailer`}
                  className="w-full h-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
