import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User as UserIcon, Star, Bookmark, Calendar, AtSign, Filter, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { Movie } from '../types';
import MovieCard from './MovieCard';
import CustomDropdown from './ui/CustomDropdown';
import HorizontalScroller from './ui/HorizontalScroller';

interface RatedMovie extends Movie {
  userRating: number;
}

interface ProfilePageProps {
  watchlist: Movie[];
  onSelectMovie: (movie: Movie | null) => void;
  onClose: () => void;
  onOpenWatchlist: () => void;
}

export default function ProfilePage({ watchlist, onSelectMovie, onClose, onOpenWatchlist }: ProfilePageProps) {
  const { user, logout } = useAuth();
  const [ratedMovies, setRatedMovies] = useState<RatedMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'rating-desc' | 'rating-asc' | 'title-asc' | 'title-desc' | 'date-desc' | 'date-asc'>('rating-desc');
  const [filterRating, setFilterRating] = useState<number | null>(null);

  // Memoized processed movies
  const processedMovies = useMemo(() => {
    let result = [...ratedMovies];

    // Filtering
    if (filterRating !== null) {
      result = result.filter(m => m.userRating === filterRating);
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortBy) {
        case 'rating-desc': return b.userRating - a.userRating;
        case 'rating-asc': return a.userRating - b.userRating;
        case 'title-asc': return a.title.localeCompare(b.title);
        case 'title-desc': return b.title.localeCompare(a.title);
        case 'date-desc': return new Date(b.release_date).getTime() - new Date(a.release_date).getTime();
        case 'date-asc': return new Date(a.release_date).getTime() - new Date(b.release_date).getTime();
        default: return 0;
      }
    });

    return result;
  }, [ratedMovies, sortBy, filterRating]);

  useEffect(() => {
    if (!user) return;

    // Fetch Ratings
    const ratingsQuery = query(
      collection(db, 'users', user.uid, 'ratings'),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribeRatings = onSnapshot(ratingsQuery, (snapshot) => {
      const items: RatedMovie[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        items.push({
          id: data.movieId,
          media_type: data.media_type || 'movie',
          title: data.title || 'Unknown Title',
          poster_path: data.poster_path || '',
          vote_average: data.vote_average || 0,
          vote_count: data.vote_count,
          release_date: data.release_date || '',
          genre_ids: data.genre_ids || [],
          userRating: data.rating
        } as RatedMovie);
      });
      setRatedMovies(items);
      setLoading(false);
    });

    return () => {
      unsubscribeRatings();
    };
  }, [user]);

  if (!user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="pt-24 sm:pt-32 px-4 sm:px-6 lg:px-12 pb-20 min-h-screen relative z-10"
    >
      {/* Header / User Info */}
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 sm:gap-8 mb-12 sm:mb-16">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-rose-500 rounded-full blur opacity-40 group-hover:opacity-75 transition duration-500" />
            {user.photoURL ? (
              <img 
                src={user.photoURL} 
                alt={user.displayName || 'User'} 
                className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full border-2 border-white/10 object-cover"
              />
            ) : (
              <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-full border-2 border-white/10 flex items-center justify-center bg-white/5 text-white/50">
                <UserIcon className="w-12 h-12 sm:w-16 sm:h-16" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 text-center md:text-left space-y-3 sm:space-y-4">
            <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tighter uppercase leading-tight break-words text-white">
              {user.displayName || 'Account'}
            </h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 text-white/70 text-xs sm:text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <AtSign className="w-4 h-4 shrink-0 text-indigo-400" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 shrink-0 text-indigo-400" />
                <span>Joined {new Date(user.metadata.creationTime || '').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
            <div className="pt-1 flex justify-center md:justify-start">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <div className="flex w-full sm:w-auto justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onOpenWatchlist}
              className="flex-1 sm:flex-none px-6 sm:px-8 py-3.5 sm:py-4 bg-white/[0.07] hover:bg-white/12 border border-white/15 rounded-2xl text-center transition-colors cursor-pointer"
            >
              <div className="text-xl sm:text-2xl font-bold text-white">{watchlist.length}</div>
              <div className="text-[11px] uppercase tracking-widest text-white/65 font-bold mt-1">Watchlist</div>
            </button>
            <div className="flex-1 sm:flex-none px-6 sm:px-8 py-3.5 sm:py-4 bg-white/[0.07] border border-white/15 rounded-2xl text-center">
              <div className="text-xl sm:text-2xl font-bold text-white">{ratedMovies.length}</div>
              <div className="text-[11px] uppercase tracking-widest text-white/65 font-bold mt-1">Rated</div>
            </div>
          </div>
        </div>

        {/* Content Tabs / Sections */}
        <div className="space-y-16">
          <section>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                  <Star className="w-6 h-6 text-rose-500 fill-rose-500" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold font-display uppercase tracking-tight">
                    Your <span className="text-brand-accent italic">Ratings</span>
                  </h2>
                  <p className="text-white/65 text-xs font-bold uppercase tracking-widest mt-1">
                    Showing {processedMovies.length} {processedMovies.length === 1 ? 'title' : 'titles'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                {/* Sort Dropdown */}
                <CustomDropdown 
                  options={[
                    { id: 'rating-desc', label: 'Highest Rated' },
                    { id: 'rating-asc', label: 'Lowest Rated' },
                    { id: 'title-asc', label: 'Title (A-Z)' },
                    { id: 'title-desc', label: 'Title (Z-A)' },
                    { id: 'date-desc', label: 'Newest First' },
                    { id: 'date-asc', label: 'Oldest First' }
                  ]}
                  value={sortBy}
                  onChange={(val) => setSortBy(val)}
                  className="w-full sm:w-auto sm:min-w-[180px]"
                />

                {/* Filter Rating */}
                <div className="flex flex-wrap items-center justify-between sm:justify-start bg-white/[0.07] border border-white/15 rounded-xl p-1 gap-0.5">
                  <button 
                    type="button"
                    onClick={() => setFilterRating(null)}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer ${filterRating === null ? 'bg-indigo-600 text-white' : 'text-white/75 hover:text-white'}`}
                  >
                    All
                  </button>
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <button 
                      type="button"
                      key={rating}
                      onClick={() => setFilterRating(rating)}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1 text-[11px] font-bold transition-all cursor-pointer ${filterRating === rating ? 'bg-indigo-600 text-white' : 'text-white/75 hover:text-white'}`}
                    >
                      <span>{rating}</span>
                      <Star className={`w-3 h-3 ${filterRating === rating ? 'fill-current' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6 lg:gap-8">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-white/5 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : processedMovies.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6 lg:gap-8">
                <AnimatePresence mode="popLayout">
                  {processedMovies.map((movie) => (
                    <motion.div 
                      key={`${movie.media_type || 'movie'}-${movie.id}`} 
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="relative group"
                    >
                      <MovieCard movie={movie} onClick={onSelectMovie} fullWidth showMediaType />
                      <div className="absolute top-3 left-3 px-2 py-1 bg-indigo-600 rounded-lg text-[11px] font-bold text-white shadow-lg flex items-center gap-1 z-10 pointer-events-none">
                        <Star className="w-3 h-3 fill-current" />
                        {movie.userRating}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-white/15 rounded-3xl">
                {filterRating !== null ? (
                  <>
                    <Filter className="w-12 h-12 text-white/30 mb-4" />
                    <p className="text-white/70 font-medium">No titles found with a {filterRating}-star rating.</p>
                    <button 
                      type="button"
                      onClick={() => setFilterRating(null)}
                      className="mt-4 text-indigo-300 font-bold hover:underline cursor-pointer"
                    >
                      Clear Filter
                    </button>
                  </>
                ) : (
                  <>
                    <Star className="w-12 h-12 text-white/30 mb-4" />
                    <p className="text-white/70 font-medium">You haven't rated any titles yet.</p>
                    <button 
                      type="button"
                      onClick={onClose}
                      className="mt-4 text-indigo-300 font-bold hover:underline cursor-pointer"
                    >
                      Start Browsing
                    </button>
                  </>
                )}
              </div>
            )}
          </section>

          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-500/15 rounded-2xl border border-indigo-400/30">
                  <Bookmark className="w-6 h-6 text-indigo-400 fill-indigo-400" />
                </div>
                <div>
                  <h2 className="text-3xl font-bold font-display uppercase tracking-tight text-white">
                    Recently <span className="text-brand-accent italic">Saved</span>
                  </h2>
                  <p className="text-white/65 text-xs font-bold uppercase tracking-widest mt-1">
                    {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} in watchlist
                  </p>
                </div>
              </div>

              {watchlist.length > 0 && (
                <button
                  type="button"
                  onClick={onOpenWatchlist}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-bold uppercase tracking-widest text-white transition-all cursor-pointer w-fit"
                >
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {watchlist.length > 0 ? (
              <HorizontalScroller
                ariaLabel="Recently Saved Watchlist"
                className="gap-4 sm:gap-6 pb-6 px-1"
              >
                {watchlist.map((movie) => (
                  <MovieCard key={`${movie.media_type || 'movie'}-${movie.id}`} movie={movie} onClick={onSelectMovie} showMediaType />
                ))}
              </HorizontalScroller>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-white/15 rounded-3xl">
                <Bookmark className="w-12 h-12 text-white/30 mb-4" />
                <p className="text-white/70 font-medium">Your watchlist is currently empty.</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 text-indigo-300 font-bold hover:underline cursor-pointer"
                >
                  Discover Titles
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </motion.div>
  );
}
