import { useEffect, useMemo, useRef, useState } from 'react';
import { X, Star, Calendar, MapPin, Film, User, Clapperboard } from 'lucide-react';
import { motion } from 'motion/react';
import { Movie, PersonDetails as PersonDetailsType, PersonMovieCredit } from '../types';
import { movieService, getImageUrl, getMediaBadgeLabel } from '../services/movieService';
import CustomDropdown from './ui/CustomDropdown';

interface PersonDetailsProps {
  personId: number;
  initialName?: string;
  initialProfilePath?: string | null;
  onClose: () => void;
  onSelectMovie: (movie: Movie) => void;
}

type CreditTab = 'cast' | 'crew';
type MediaFilter = 'all' | 'movie' | 'tv';
type SortOption = 'popularity' | 'rating' | 'newest';

function calculateAge(birthday: string, deathday?: string | null): number | null {
  const birth = new Date(birthday);
  if (Number.isNaN(birth.getTime())) return null;
  const end = deathday ? new Date(deathday) : new Date();
  let age = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export default function PersonDetails({
  personId,
  initialName,
  initialProfilePath,
  onClose,
  onSelectMovie,
}: PersonDetailsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [person, setPerson] = useState<PersonDetailsType | null>(null);
  const [castCredits, setCastCredits] = useState<PersonMovieCredit[]>([]);
  const [crewCredits, setCrewCredits] = useState<PersonMovieCredit[]>([]);
  const [activeTab, setActiveTab] = useState<CreditTab>('cast');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const [bioExpanded, setBioExpanded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    containerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    setIsScrolled(false);
    setBioExpanded(false);
    setMediaFilter('all');
    setLoading(true);

    Promise.all([
      movieService.getPersonDetails(personId),
      movieService.getPersonCombinedCredits(personId),
    ])
      .then(([personData, creditsData]) => {
        if (!active) return;

        setPerson(personData);

        const castMap = new Map<string, PersonMovieCredit>();
        (creditsData.cast || []).forEach((credit: PersonMovieCredit) => {
          const key = `${credit.media_type || 'movie'}-${credit.id}`;
          const existing = castMap.get(key);
          if (existing) {
            if (credit.character && existing.character && !existing.character.includes(credit.character)) {
              existing.character = `${existing.character} / ${credit.character}`;
            }
          } else {
            castMap.set(key, { ...credit });
          }
        });
        const uniqueCast = Array.from(castMap.values());

        const crewMap = new Map<string, PersonMovieCredit>();
        (creditsData.crew || []).forEach((credit: PersonMovieCredit) => {
          const key = `${credit.media_type || 'movie'}-${credit.id}`;
          const existing = crewMap.get(key);
          if (existing) {
            if (credit.job && existing.job && !existing.job.includes(credit.job)) {
              existing.job = `${existing.job}, ${credit.job}`;
            }
          } else {
            crewMap.set(key, { ...credit });
          }
        });
        const uniqueCrew = Array.from(crewMap.values());

        setCastCredits(uniqueCast);
        setCrewCredits(uniqueCrew);

        if (personData.known_for_department !== 'Acting' && uniqueCrew.length > 0) {
          setActiveTab('crew');
        } else if (uniqueCast.length > 0) {
          setActiveTab('cast');
        } else if (uniqueCrew.length > 0) {
          setActiveTab('crew');
        }
      })
      .catch((err) => {
        console.error('Error loading person details:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [personId]);

  const sortedCredits = useMemo(() => {
    let list = [...(activeTab === 'cast' ? castCredits : crewCredits)];
    if (mediaFilter !== 'all') {
      list = list.filter((c) => (c.media_type || 'movie') === mediaFilter);
    }
    list.sort((a, b) => {
      if (sortBy === 'rating') {
        const scoreA = (a.vote_count || 0) >= 20 ? a.vote_average || 0 : (a.vote_average || 0) * 0.5;
        const scoreB = (b.vote_count || 0) >= 20 ? b.vote_average || 0 : (b.vote_average || 0) * 0.5;
        return scoreB - scoreA;
      }
      if (sortBy === 'newest') {
        const timeA = a.release_date ? new Date(a.release_date).getTime() : 0;
        const timeB = b.release_date ? new Date(b.release_date).getTime() : 0;
        return timeB - timeA;
      }
      return (b.popularity || 0) - (a.popularity || 0);
    });
    return list;
  }, [activeTab, castCredits, crewCredits, mediaFilter, sortBy]);

  const displayName = person?.name || initialName || 'Loading...';
  const profilePath = person?.profile_path ?? initialProfilePath ?? null;
  const age = person?.birthday ? calculateAge(person.birthday, person.deathday) : null;
  const biography = person?.biography?.trim() || '';
  const isLongBio = biography.length > 420;

  return (
    <motion.div
      ref={containerRef}
      onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 60)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[115] bg-[#050505] overflow-y-auto overflow-x-clip"
    >
      {/* Background Mesh Gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-[-200px] left-[-200px] w-[700px] h-[700px] mesh-indigo opacity-40" />
        <div className="absolute bottom-[-100px] right-[-100px] w-[550px] h-[550px] mesh-rose opacity-30" />
      </div>

      {/* Persistent Sticky Header */}
      <header
        className={`sticky top-0 z-40 flex items-center justify-between gap-4 px-4 sm:px-8 py-4 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#050505]/95 backdrop-blur-xl border-b border-white/15 shadow-lg shadow-black/40'
            : 'bg-gradient-to-b from-[#050505]/90 via-[#050505]/40 to-transparent'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close person details"
            className="p-2.5 rounded-full bg-white/15 backdrop-blur-xl border border-white/20 hover:bg-white/25 text-white transition-all cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
          <span
            className={`text-sm sm:text-base font-bold font-display tracking-tight text-white truncate transition-opacity duration-300 ${
              isScrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {displayName}
          </span>
        </div>

        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/65 hidden sm:inline">
          Filmography &amp; Credits
        </span>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-6 pb-20">
        {/* Person Overview */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-start mb-12 sm:mb-16">
          <div className="md:col-span-4 lg:col-span-3 max-w-[190px] sm:max-w-[240px] md:max-w-[260px] mx-auto md:mx-0 w-full">
            <div className="aspect-[2/3] rounded-2xl sm:rounded-3xl overflow-hidden glass-card border border-white/15 shadow-2xl">
              {profilePath ? (
                <img
                  src={getImageUrl(profilePath, 'h632')}
                  alt={displayName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-white/5 text-white/50 gap-3">
                  <User className="w-16 h-16 stroke-1" />
                  <span className="text-xs uppercase tracking-widest">No Portrait</span>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9 space-y-5 sm:space-y-6">
            <div>
              {person?.known_for_department && (
                <span className="inline-flex items-center gap-1.5 text-indigo-300 font-bold uppercase tracking-[0.18em] text-[11px] bg-indigo-500/15 px-3 py-1 rounded-full border border-indigo-400/30 mb-3 sm:mb-4">
                  <Clapperboard className="w-3 h-3" />
                  {person.known_for_department}
                </span>
              )}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-display tracking-tighter text-white">
                {displayName}
              </h1>
            </div>

            {!loading && (
              <div className="flex flex-wrap gap-6 text-sm text-white/80">
                {person?.birthday && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>
                      {person.birthday}
                      {age !== null && !person.deathday ? ` (${age} yrs)` : ''}
                      {person.deathday ? ` — ${person.deathday}${age !== null ? ` (aged ${age})` : ''}` : ''}
                    </span>
                  </div>
                )}
                {person?.place_of_birth && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{person.place_of_birth}</span>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <h2 className="text-xs uppercase tracking-[0.25em] text-white/65 font-bold">Biography</h2>
              {loading ? (
                <div className="space-y-3 pt-1">
                  <div className="h-4 bg-white/10 rounded w-full animate-pulse" />
                  <div className="h-4 bg-white/10 rounded w-5/6 animate-pulse" />
                  <div className="h-4 bg-white/10 rounded w-2/3 animate-pulse" />
                </div>
              ) : biography ? (
                <div>
                  <p className="text-base leading-relaxed text-white/85 whitespace-pre-line">
                    {isLongBio && !bioExpanded ? `${biography.slice(0, 420)}...` : biography}
                  </p>
                  {isLongBio && (
                    <button
                      type="button"
                      onClick={() => setBioExpanded((prev) => !prev)}
                      className="mt-3 text-xs font-bold uppercase tracking-widest text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer"
                    >
                      {bioExpanded ? 'Show Less' : 'Read Full Biography'}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-sm text-white/65 italic">
                  No biography is available for {displayName}.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Filmography Section */}
        <section className="space-y-8 border-t border-white/15 pt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold font-display uppercase tracking-tight text-white">
                Filmography
              </h2>
              <div className="flex flex-wrap gap-2">
                {castCredits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('cast')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border cursor-pointer ${
                      activeTab === 'cast'
                        ? 'bg-indigo-600 border-indigo-400/60 text-white'
                        : 'bg-white/[0.07] border-white/15 text-white/80 hover:text-white hover:bg-white/15'
                    }`}
                  >
                    Acting ({castCredits.length})
                  </button>
                )}
                {crewCredits.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('crew')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all border cursor-pointer ${
                      activeTab === 'crew'
                        ? 'bg-rose-600 border-rose-400/60 text-white'
                        : 'bg-white/[0.07] border-white/15 text-white/80 hover:text-white hover:bg-white/15'
                    }`}
                  >
                    Directing &amp; Crew ({crewCredits.length})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'movie', 'tv'] as MediaFilter[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMediaFilter(type)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                      mediaFilter === type
                        ? 'bg-white/20 border-white/30 text-white'
                        : 'bg-white/[0.05] border-white/10 text-white/75 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {type === 'all' ? 'All Titles' : type === 'movie' ? 'Movies' : 'TV Series'}
                  </button>
                ))}
              </div>
            </div>

            <CustomDropdown
              label="Sort By"
              options={[
                { id: 'popularity', label: 'Most Popular' },
                { id: 'rating', label: 'Highest Rated' },
                { id: 'newest', label: 'Newest First' },
              ]}
              value={sortBy}
              onChange={(val) => setSortBy(val as SortOption)}
              className="w-full sm:w-auto sm:min-w-[180px]"
            />
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="aspect-[2/3] rounded-2xl bg-white/5 animate-pulse" />
                  <div className="h-4 bg-white/5 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-white/5 rounded w-1/2 animate-pulse" />
                </div>
              ))}
            </div>
          ) : sortedCredits.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
              {sortedCredits.map((credit) => {
                const roleLabel = activeTab === 'cast' ? credit.character : credit.job;
                const year = credit.release_date ? credit.release_date.split('-')[0] : 'TBA';
                const badge = getMediaBadgeLabel(credit);

                return (
                  <button
                    key={`${activeTab}-${credit.media_type || 'movie'}-${credit.id}`}
                    type="button"
                    onClick={() =>
                      onSelectMovie({
                        id: credit.id,
                        media_type: credit.media_type || 'movie',
                        title: credit.title,
                        overview: credit.overview || '',
                        poster_path: credit.poster_path || '',
                        backdrop_path: credit.backdrop_path || '',
                        release_date: credit.release_date || '',
                        vote_average: credit.vote_average || 0,
                        vote_count: credit.vote_count,
                        genre_ids: credit.genre_ids || [],
                      })
                    }
                    className="group text-left flex flex-col focus:outline-none cursor-pointer"
                  >
                    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl glass-card shadow-lg transition-all duration-300 group-hover:border-white/30 group-hover:-translate-y-1">
                      {credit.poster_path ? (
                        <img
                          src={getImageUrl(credit.poster_path, 'w342')}
                          alt={credit.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-white/5 text-white/60 p-4 text-center gap-2">
                          <Film className="w-8 h-8" />
                          <span className="text-xs line-clamp-2">{credit.title}</span>
                        </div>
                      )}
                      {credit.vote_average > 0 && credit.vote_count !== 0 ? (
                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/15">
                          <Star className="w-3 h-3 text-indigo-400 fill-indigo-400" />
                          <span className="text-[11px] font-bold text-white">
                            {credit.vote_average.toFixed(1)}
                          </span>
                        </div>
                      ) : (
                        <div className="absolute top-2.5 right-2.5 px-2 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/15">
                          <span className="text-[10px] font-medium text-white/80">No ratings</span>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 space-y-0.5">
                      <h3 className="text-sm font-semibold text-white/95 truncate group-hover:text-indigo-300 transition-colors">
                        {credit.title}
                      </h3>
                      <p className="text-xs text-white/70 truncate">
                        {year} &bull; {badge}
                      </p>
                      {roleLabel && (
                        <p className="text-xs text-white/75 truncate italic">
                          {activeTab === 'cast' ? `as ${roleLabel}` : roleLabel}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-20 text-center text-white/70">
              No credits found for this filter.
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
}

