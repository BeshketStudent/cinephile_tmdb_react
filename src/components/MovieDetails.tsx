import { useEffect, useRef, useState } from 'react';
import { X, Star, Bookmark, Play, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Movie, MovieDetails as MovieDetailsType, Cast, Crew } from '../types';
import { movieService, getImageUrl, getMediaBadgeLabel, getMediaDocId } from '../services/movieService';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import HorizontalScroller from './ui/HorizontalScroller';
import PosterArtwork, { getCinemaPalette } from './ui/PosterArtwork';

interface PersonSummary {
  id: number;
  name: string;
  profile_path?: string | null;
}

interface MovieDetailsProps {
  movie: Movie;
  onClose: () => void;
  onSelectMovie: (movie: Movie) => void;
  onSelectPerson: (person: PersonSummary) => void;
  onAuthRequired: () => void;
  disableEscape?: boolean;
}

const KEY_CREW_JOBS = [
  'Creator',
  'Director',
  'Executive Producer',
  'Writer',
  'Screenplay',
  'Story',
  'Producer',
  'Original Music Composer',
  'Director of Photography',
];

export default function MovieDetails({ movie, onClose, onSelectMovie, onSelectPerson, onAuthRequired, disableEscape = false }: MovieDetailsProps) {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [details, setDetails] = useState<MovieDetailsType | null>(null);
  const [cast, setCast] = useState<Cast[]>([]);
  const [keyCrew, setKeyCrew] = useState<Crew[]>([]);
  const [similar, setSimilar] = useState<Movie[]>([]);
  const [trailer, setTrailer] = useState<string | null>(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const mediaType = movie.media_type || 'movie';
  const isSeries = mediaType === 'tv';
  const docId = getMediaDocId(movie.id, mediaType);
  const badgeLabel = getMediaBadgeLabel(details || movie);

  useEffect(() => {
    if (disableEscape) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showTrailer) {
          setShowTrailer(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTrailer, onClose, disableEscape]);

  useEffect(() => {
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setIsScrolled(false);
    setLoading(true);
    setDetails(null);
    setTrailer(null);
    setShowTrailer(false);
    
    Promise.all([
      movieService.getMediaDetails(movie.id, mediaType),
      movieService.getMediaCredits(movie.id, mediaType),
      movieService.getSimilarMedia(movie.id, mediaType),
      movieService.getMediaVideos(movie.id, mediaType)
    ]).then(([detailsData, creditsData, similarData, videosData]) => {
      setDetails(detailsData);
      setCast((creditsData.cast || []).slice(0, 12));

      const crewMap = new Map<number, Crew>();

      // Include TV show creators first if available
      (detailsData.created_by || []).forEach((creator: { id: number; name: string; profile_path: string | null }) => {
        crewMap.set(creator.id, {
          id: creator.id,
          name: creator.name,
          job: 'Creator',
          department: 'Creating',
          profile_path: creator.profile_path,
        });
      });

      (creditsData.crew || [])
        .filter((member: Crew) => KEY_CREW_JOBS.includes(member.job))
        .sort((a: Crew, b: Crew) => KEY_CREW_JOBS.indexOf(a.job) - KEY_CREW_JOBS.indexOf(b.job))
        .forEach((member: Crew) => {
          const existing = crewMap.get(member.id);
          if (existing) {
            if (!existing.job.includes(member.job)) {
              existing.job = `${existing.job}, ${member.job}`;
            }
          } else {
            crewMap.set(member.id, { ...member });
          }
        });
      setKeyCrew(Array.from(crewMap.values()).slice(0, 6));

      setSimilar((similarData.results || []).slice(0, 12));
      
      const trailerVideo = (videosData.results || []).find(
        (v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
      );
      if (trailerVideo) {
        setTrailer(trailerVideo.key);
      }
      
      setLoading(false);
    });

    if (user) {
      const watchlistRef = doc(db, 'users', user.uid, 'watchlist', docId);
      getDoc(watchlistRef).then((docSnap) => {
        setIsInWatchlist(docSnap.exists());
      });

      const ratingRef = doc(db, 'users', user.uid, 'ratings', docId);
      getDoc(ratingRef).then((docSnap) => {
        if (docSnap.exists()) {
          setUserRating(docSnap.data().rating);
        } else {
          setUserRating(null);
        }
      });
    } else {
      setIsInWatchlist(false);
      setUserRating(null);
    }
  }, [movie, mediaType, docId, user]);

  const toggleWatchlist = async () => {
    if (!user) {
      onAuthRequired();
      return;
    }

    setActionLoading(true);
    const watchlistRef = doc(db, 'users', user.uid, 'watchlist', docId);

    try {
      if (isInWatchlist) {
        await deleteDoc(watchlistRef);
        setIsInWatchlist(false);
      } else {
        await setDoc(watchlistRef, {
          id: movie.id,
          media_type: mediaType,
          title: movie.title,
          poster_path: movie.poster_path,
          vote_average: movie.vote_average,
          vote_count: movie.vote_count ?? null,
          release_date: movie.release_date,
          genre_ids: movie.genre_ids || [],
          addedAt: serverTimestamp()
        });
        setIsInWatchlist(true);
      }
    } catch (error) {
      console.error("Error toggling watchlist:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRate = async (rating: number) => {
    if (!user) {
      onAuthRequired();
      return;
    }

    const ratingRef = doc(db, 'users', user.uid, 'ratings', docId);

    try {
      if (userRating === rating) {
        await deleteDoc(ratingRef);
        setUserRating(null);
      } else {
        await setDoc(ratingRef, {
          movieId: movie.id,
          media_type: mediaType,
          title: movie.title,
          poster_path: movie.poster_path,
          vote_average: movie.vote_average,
          vote_count: movie.vote_count ?? null,
          release_date: movie.release_date,
          genre_ids: movie.genre_ids || [],
          rating: rating,
          updatedAt: serverTimestamp()
        });
        setUserRating(rating);
      }
    } catch (error) {
      console.error("Error saving rating:", error);
    }
  };

  const releaseYear = (details?.release_date || movie.release_date)?.split('-')[0];
  const metadataItems: string[] = [];

  if (releaseYear) {
    metadataItems.push(releaseYear);
  }

  if (details) {
    if (isSeries) {
      if (details.number_of_seasons && details.number_of_seasons > 0) {
        metadataItems.push(
          `${details.number_of_seasons} ${details.number_of_seasons === 1 ? 'Season' : 'Seasons'}`
        );
      }
      if (details.number_of_episodes && details.number_of_episodes > 0) {
        const epLabel = `${details.number_of_episodes} ${details.number_of_episodes === 1 ? 'Episode' : 'Episodes'}`;
        metadataItems.push(details.runtime > 0 ? `${epLabel} (~${details.runtime} min)` : epLabel);
      } else if (details.runtime > 0) {
        metadataItems.push(`~${details.runtime} min`);
      }
    } else if (details.runtime > 0) {
      metadataItems.push(`${details.runtime} min`);
    }

    if (details.production_countries && details.production_countries.length > 0) {
      metadataItems.push(details.production_countries.map((c) => c.name).join(', '));
    }

    if (details.status) {
      metadataItems.push(details.status);
    }
  }

  const avgRating = details?.vote_average ?? movie.vote_average;
  const voteCount = details?.vote_count ?? movie.vote_count;
  const hasTmdbRatings = avgRating > 0 && voteCount !== 0;

  return (
    <motion.div
      ref={containerRef}
      onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 80)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-[#050505] overflow-y-auto overflow-x-clip"
    >
      <AnimatePresence>
        {showTrailer && trailer && (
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
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/80 truncate pr-4">
                  {movie.title} &bull; Official Trailer
                </span>
                <button
                  type="button"
                  onClick={() => setShowTrailer(false)}
                  aria-label="Close trailer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer shrink-0"
                >
                  <span>Close</span>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/15">
                <iframe
                  src={`https://www.youtube.com/embed/${trailer}?autoplay=1`}
                  title="Official Trailer"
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

      {/* Background Mesh Gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-[-200px] left-[-200px] w-[800px] h-[800px] mesh-indigo opacity-40" />
        <div className="absolute bottom-[-100px] right-[-100px] w-[600px] h-[600px] mesh-rose opacity-30" />
      </div>

      {/* Persistent Sticky Controls Bar */}
      <header
        className={`sticky top-0 z-40 flex items-center justify-between gap-3 px-4 sm:px-8 py-4 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#050505]/95 backdrop-blur-xl border-b border-white/15 shadow-lg shadow-black/40'
            : 'bg-gradient-to-b from-black/85 via-black/40 to-transparent'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2.5 sm:p-3 rounded-full bg-black/60 backdrop-blur-xl border border-white/20 hover:bg-white/20 text-white transition-all shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
          <span
            className={`text-sm sm:text-base font-bold font-display tracking-tight text-white truncate transition-opacity duration-300 ${
              isScrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {movie.title}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {trailer && (
            <button
              type="button"
              onClick={() => setShowTrailer(true)}
              className="flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-lg shadow-indigo-600/25 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span className="hidden md:inline text-xs uppercase tracking-widest">Watch Trailer</span>
            </button>
          )}
          <button
            type="button"
            onClick={toggleWatchlist}
            disabled={actionLoading}
            aria-label={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            title={isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
            className={`p-2.5 rounded-full backdrop-blur-xl border transition-all cursor-pointer ${
              isInWatchlist
                ? 'bg-indigo-600/25 border-indigo-400/50 text-indigo-300'
                : 'bg-black/60 border-white/20 hover:bg-white/20 text-white'
            }`}
          >
            <Bookmark className={`w-5 h-5 ${isInWatchlist ? 'fill-indigo-400 text-indigo-400' : ''}`} />
          </button>
        </div>
      </header>

      {/* Background Header */}
      <div className="relative -mt-[74px] h-[40vh] md:h-[65vh] w-full overflow-hidden">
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
              className={`pointer-events-none absolute -top-20 left-1/4 w-[36rem] h-[36rem] rounded-full blur-[120px] ${getCinemaPalette(movie.title).glowTop}`}
            />
            <div
              className={`pointer-events-none absolute bottom-0 right-1/4 w-[28rem] h-[28rem] rounded-full blur-[120px] ${getCinemaPalette(movie.title).glowBottom}`}
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-black/45 to-transparent" />
      </div>

      <div className="relative z-10 -mt-20 md:-mt-40 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
          {/* Left: Poster */}
          <div className="lg:col-span-4 w-48 sm:w-64 lg:w-full mx-auto lg:mx-0">
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="aspect-[2/3] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/20 ring-1 ring-white/10"
            >
              <PosterArtwork
                posterPath={movie.poster_path}
                title={movie.title}
                year={movie.release_date ? movie.release_date.split('-')[0] : 'TBA'}
                badgeLabel={badgeLabel}
                size="w780"
                variant="detail"
              />
            </motion.div>
          </div>

          {/* Right: Detailed Info */}
          <div className="lg:col-span-8 pt-2 sm:pt-6 lg:pt-8">
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              {/* Category & Genres Kicker */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 mb-3 text-xs font-semibold tracking-wider uppercase">
                <span className="text-indigo-300">{badgeLabel}</span>
                {details?.genres && details.genres.slice(0, 3).map((g) => (
                  <span key={g.id} className="inline-flex items-center gap-2.5 text-slate-300">
                    <span aria-hidden="true" className="text-white/30">&bull;</span>
                    <span>{g.name}</span>
                  </span>
                ))}
              </div>

              {/* Title */}
              <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold font-display tracking-tight text-white leading-[1.05] [text-wrap:balance]">
                {movie.title}
              </h1>

              {/* Consolidated Scannable Metadata Row */}
              {metadataItems.length > 0 && (
                <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-[15px] text-slate-300 font-medium leading-relaxed">
                  {metadataItems.map((item, idx) => (
                    <span key={`${item}-${idx}`} className="inline-flex items-center gap-2.5">
                      {idx > 0 && (
                        <span aria-hidden="true" className="text-slate-500">&bull;</span>
                      )}
                      <span className="tabular-nums">{item}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Tagline */}
              {details?.tagline && (
                <p className="mt-3.5 text-base sm:text-lg italic text-slate-300 font-normal max-w-prose">
                  {details.tagline}
                </p>
              )}

              {/* Elevated Primary CTA */}
              {trailer && (
                <div className="mt-6">
                  <motion.button
                    type="button"
                    onClick={() => setShowTrailer(true)}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="inline-flex items-center justify-center gap-2.5 w-full sm:w-fit px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-950 font-semibold text-sm tracking-wide border border-white/25 shadow-lg shadow-black/40 transition-all group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505]"
                  >
                    <Play className="w-4 h-4 fill-slate-950 text-slate-950 shrink-0 transition-transform group-hover:scale-110" />
                    <span>Watch Official Trailer</span>
                  </motion.button>
                </div>
              )}

              {/* Dedicated Compact Ratings Strip (Interactive & High-Priority Only) */}
              <div className="mt-6 inline-flex flex-wrap items-center gap-x-6 sm:gap-x-8 gap-y-4 px-5 py-3.5 rounded-2xl bg-white/[0.04] border border-white/10">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    TMDB Average
                  </span>
                  {hasTmdbRatings ? (
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 fill-indigo-400" />
                      <span className="text-lg sm:text-xl font-bold text-white tabular-nums">
                        {avgRating.toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400 font-medium tabular-nums">/ 10</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-slate-300">
                      <Star className="w-4 h-4 text-slate-400" />
                      <span className="text-sm font-medium">No ratings</span>
                    </div>
                  )}
                </div>

                <div className="hidden sm:block h-9 w-px bg-white/10" aria-hidden="true" />

                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Your Rating
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        aria-label={`Rate ${star} out of 5 stars`}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        onClick={() => handleRate(star)}
                        className="p-0.5 rounded transition-transform active:scale-90 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      >
                        <Star
                          className={`w-5 h-5 sm:w-[22px] sm:h-[22px] transition-colors ${
                            star <= (hoverRating || userRating || 0)
                              ? 'text-rose-400 fill-rose-400'
                              : 'text-slate-500 fill-transparent hover:text-slate-300'
                          } ${star <= (userRating || 0) && !hoverRating ? 'text-indigo-400 fill-indigo-400' : ''}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hero Overview: Calm, Self-Contained Synopsis Zone */}
              <section className="mt-8 sm:mt-9">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
                  Synopsis
                </h2>
                <p className="text-base sm:text-[17px] leading-relaxed text-slate-200 font-normal max-w-prose">
                  {movie.overview || 'No synopsis available.'}
                </p>
              </section>

              {/* Cast Section — Separated with Generous Breathing Room & Hairline Divider */}
              {cast.length > 0 && (
                <section className="mt-10 sm:mt-12 pt-8 sm:pt-10 border-t border-white/10">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Starring
                    </h2>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Select a person to view filmography
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                    {cast.map((actor) => (
                      <button
                        key={actor.id}
                        type="button"
                        onClick={() =>
                          onSelectPerson({
                            id: actor.id,
                            name: actor.name,
                            profile_path: actor.profile_path,
                          })
                        }
                        className="flex flex-col gap-3 group text-left cursor-pointer rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      >
                        <div className="aspect-square w-full rounded-2xl overflow-hidden glass-card transition-all duration-300 group-hover:scale-105 group-hover:border-indigo-400/60">
                          {actor.profile_path ? (
                            <img
                              src={getImageUrl(actor.profile_path, 'w185')}
                              alt={actor.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <User className="w-8 h-8 stroke-1" />
                            </div>
                          )}
                        </div>
                        <div className="w-full">
                          <p className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
                            {actor.name}
                          </p>
                          <p className="text-xs text-slate-300 truncate italic mt-0.5">
                            {actor.character}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {keyCrew.length > 0 && (
                <section className="mt-10 sm:mt-12 pt-8 border-t border-white/10">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-5">
                    Key Crew
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
                    {keyCrew.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() =>
                          onSelectPerson({
                            id: member.id,
                            name: member.name,
                            profile_path: member.profile_path,
                          })
                        }
                        className="flex items-center gap-3 p-3 rounded-2xl glass-card hover:bg-white/10 hover:border-indigo-400/50 transition-all text-left group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      >
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-white/5 border border-white/15 shrink-0 flex items-center justify-center">
                          {member.profile_path ? (
                            <img
                              src={getImageUrl(member.profile_path, 'w185')}
                              alt={member.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <User className="w-5 h-5 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
                            {member.name}
                          </p>
                          <p className="text-xs text-slate-300 truncate mt-0.5">{member.job}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </motion.div>
          </div>
        </div>

        {/* Similar Section */}
        {!loading && similar.length > 0 && (
          <section className="mt-20">
            <h3 className="text-2xl font-bold font-display uppercase tracking-tight mb-8 text-white">Related Recommendations</h3>
            <HorizontalScroller
              ariaLabel="Related Recommendations"
              className="gap-4 sm:gap-6 pb-8 px-1"
            >
              {similar.map((m) => (
                <motion.div
                  key={`${m.media_type || mediaType}-${m.id}`}
                  whileHover={{ y: -5 }}
                  className="flex-none w-40 md:w-48 cursor-pointer group"
                  onClick={() => onSelectMovie(m)}
                >
                  <div className="aspect-[2/3] rounded-xl overflow-hidden border border-white/15 mb-3 shadow-lg group-hover:border-white/30 transition-colors">
                    <PosterArtwork
                      posterPath={m.poster_path}
                      title={m.title}
                      year={m.release_date ? m.release_date.split('-')[0] : 'TBA'}
                      badgeLabel={getMediaBadgeLabel(m)}
                      size="w342"
                    />
                  </div>
                  <p className="text-xs font-medium text-white/90 group-hover:text-indigo-300 transition-colors line-clamp-1 text-center">{m.title}</p>
                </motion.div>
              ))}
            </HorizontalScroller>
          </section>
        )}
      </div>
    </motion.div>
  );
}

