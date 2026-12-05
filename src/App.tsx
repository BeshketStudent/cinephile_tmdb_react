import { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MediaCategory, MediaType, Movie, PersonSearchResult } from './types';
import { getCategoryConfig, movieService } from './services/movieService';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import MovieCard from './components/MovieCard';
import PersonSearchCard from './components/PersonSearchCard';
import CategoryBar from './components/CategoryBar';
import CustomDropdown from './components/ui/CustomDropdown';
import HorizontalScroller from './components/ui/HorizontalScroller';
import BrandLogo from './components/BrandLogo';
import { AlertCircle, Bookmark } from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import { db } from './lib/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { HeroSkeleton, MovieListSkeleton } from './components/Skeletons';

const MovieDetails = lazy(() => import('./components/MovieDetails'));
const PersonDetails = lazy(() => import('./components/PersonDetails'));
const LoginModal = lazy(() => import('./components/LoginModal'));
const ProfilePage = lazy(() => import('./components/ProfilePage'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const AdvancedSearch = lazy(() => import('./components/AdvancedSearch'));

type ViewState = 'home' | 'watchlist' | 'profile' | 'search' | 'privacy' | 'terms';

interface SelectedPerson {
  id: number;
  name: string;
  profile_path?: string | null;
}

function parseQueryParams(search: string): {
  mediaId: number | null;
  mediaType: MediaType;
  personId: number | null;
} {
  const params = new URLSearchParams(search);
  const movieRaw = params.get('movie');
  const tvRaw = params.get('tv');
  const personRaw = params.get('person');

  let mediaId: number | null = null;
  let mediaType: MediaType = 'movie';

  if (tvRaw && /^\d+$/.test(tvRaw)) {
    mediaId = Number(tvRaw);
    mediaType = 'tv';
  } else if (movieRaw && /^\d+$/.test(movieRaw)) {
    mediaId = Number(movieRaw);
    mediaType = 'movie';
  }

  const personId = personRaw && /^\d+$/.test(personRaw) ? Number(personRaw) : null;
  return { mediaId, mediaType, personId };
}

function buildQueryUrl(
  mediaId: number | null,
  mediaType: MediaType,
  personId: number | null
): string {
  const params = new URLSearchParams(window.location.search);
  params.delete('movie');
  params.delete('tv');

  if (mediaId !== null) {
    params.set(mediaType === 'tv' ? 'tv' : 'movie', String(mediaId));
  }

  if (personId !== null) {
    params.set('person', String(personId));
  } else {
    params.delete('person');
  }

  const qs = params.toString();
  return `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
}

export default function App() {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState<MediaCategory>('movies');
  const [trending, setTrending] = useState<Movie[]>([]);
  const [popular, setPopular] = useState<Movie[]>([]);
  const [topRated, setTopRated] = useState<Movie[]>([]);
  const [movieGenres, setMovieGenres] = useState<{ id: number; name: string }[]>([]);
  const [tvGenres, setTvGenres] = useState<{ id: number; name: string }[]>([]);
  const [popularGenre, setPopularGenre] = useState<number | null>(null);
  const [topRatedGenre, setTopRatedGenre] = useState<number | null>(null);
  const [popularPage, setPopularPage] = useState(1);
  const [topRatedPage, setTopRatedPage] = useState(1);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [loadingPopular, setLoadingPopular] = useState(false);
  const [loadingTopRated, setLoadingTopRated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    titles: Movie[];
    people: PersonSearchResult[];
    topResultType: 'title' | 'person';
  } | null>(null);
  const [searchTab, setSearchTab] = useState<'all' | 'titles' | 'people'>('all');
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<SelectedPerson | null>(null);
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [currentView, setCurrentView] = useState<ViewState>('home');
  const [showLogin, setShowLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const mediaCacheRef = useRef<Map<string, Movie>>(new Map());
  const personCacheRef = useRef<Map<number, SelectedPerson>>(new Map());
  const selectedMovieRef = useRef<Movie | null>(null);
  const pushedCountRef = useRef(0);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRequestIdRef = useRef(0);

  const categoryConfig = getCategoryConfig(activeCategory);

  const currentGenres = useMemo(() => {
    const source = categoryConfig.mediaType === 'tv' ? tvGenres : movieGenres;
    return source.filter((g) => !categoryConfig.excludedGenreIds.includes(g.id));
  }, [categoryConfig, movieGenres, tvGenres]);

  useEffect(() => {
    selectedMovieRef.current = selectedMovie;
  }, [selectedMovie]);

  const toCleanMovie = useCallback((movie: Movie): Movie => ({
    id: movie.id,
    media_type: movie.media_type || 'movie',
    title: movie.title,
    overview: movie.overview || '',
    poster_path: movie.poster_path || '',
    backdrop_path: movie.backdrop_path || '',
    release_date: movie.release_date || '',
    vote_average: movie.vote_average || 0,
    vote_count: movie.vote_count,
    genre_ids: Array.isArray(movie.genre_ids) ? [...movie.genre_ids] : [],
  }), []);

  const syncFromUrl = useCallback(() => {
    const { mediaId, mediaType, personId } = parseQueryParams(window.location.search);

    if (mediaId === null) {
      setSelectedMovie(null);
      pushedCountRef.current = 0;
    } else {
      const cacheKey = `${mediaType}-${mediaId}`;
      const cachedMedia = mediaCacheRef.current.get(cacheKey);
      if (cachedMedia) {
        setSelectedMovie(cachedMedia);
      } else {
        movieService
          .getMediaDetails(mediaId, mediaType)
          .then((data) => {
            const clean = toCleanMovie(data);
            mediaCacheRef.current.set(cacheKey, clean);
            const current = parseQueryParams(window.location.search);
            if (current.mediaId === mediaId && current.mediaType === mediaType) {
              setSelectedMovie(clean);
            }
          })
          .catch(() => {
            const current = parseQueryParams(window.location.search);
            if (current.mediaId === mediaId && current.mediaType === mediaType) {
              setSelectedMovie(null);
            }
          });
      }
    }

    if (personId === null) {
      setSelectedPerson(null);
    } else {
      const cachedPerson = personCacheRef.current.get(personId);
      if (cachedPerson) {
        setSelectedPerson(cachedPerson);
      } else {
        setSelectedPerson({ id: personId, name: '' });
      }
    }
  }, [toCleanMovie]);

  useEffect(() => {
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [syncFromUrl]);

  const openMovie = useCallback((movie: Movie | null) => {
    if (!movie) {
      setSelectedPerson(null);
      setSelectedMovie(null);
      window.history.replaceState(null, '', buildQueryUrl(null, 'movie', null));
      pushedCountRef.current = 0;
      return;
    }

    const clean = toCleanMovie(movie);
    const mediaType = clean.media_type || 'movie';
    mediaCacheRef.current.set(`${mediaType}-${clean.id}`, clean);

    const { mediaId, mediaType: currentType, personId } = parseQueryParams(window.location.search);
    if (mediaId !== clean.id || currentType !== mediaType || personId !== null) {
      window.history.pushState(
        { mediaId: clean.id, mediaType, personId: null },
        '',
        buildQueryUrl(clean.id, mediaType, null)
      );
      pushedCountRef.current += 1;
    }

    setSelectedPerson(null);
    setSelectedMovie(clean);
  }, [toCleanMovie]);

  const closeMovie = useCallback(() => {
    setSelectedPerson(null);
    setSelectedMovie(null);
    const { mediaId, personId } = parseQueryParams(window.location.search);
    if (mediaId !== null || personId !== null) {
      if (pushedCountRef.current === 1) {
        pushedCountRef.current = 0;
        const beforeSearch = window.location.search;
        window.history.back();
        window.setTimeout(() => {
          if (window.location.search === beforeSearch) {
            window.history.replaceState(null, '', buildQueryUrl(null, 'movie', null));
          }
        }, 80);
      } else {
        pushedCountRef.current = 0;
        window.history.replaceState(null, '', buildQueryUrl(null, 'movie', null));
      }
    }
  }, []);

  const openPerson = useCallback((person: SelectedPerson) => {
    personCacheRef.current.set(person.id, person);
    const parsed = parseQueryParams(window.location.search);
    const currentMediaId = selectedMovieRef.current?.id ?? parsed.mediaId;
    const currentMediaType: MediaType = selectedMovieRef.current?.media_type ?? parsed.mediaType;
    if (parsed.personId !== person.id) {
      window.history.pushState(
        { mediaId: currentMediaId, mediaType: currentMediaType, personId: person.id },
        '',
        buildQueryUrl(currentMediaId, currentMediaType, person.id)
      );
      pushedCountRef.current += 1;
    }
    setSelectedPerson(person);
  }, []);

  const closePerson = useCallback(() => {
    setSelectedPerson(null);
    const { mediaId, mediaType, personId } = parseQueryParams(window.location.search);
    if (personId !== null) {
      if (pushedCountRef.current > 0) {
        pushedCountRef.current = Math.max(0, pushedCountRef.current - 1);
        const beforeSearch = window.location.search;
        window.history.back();
        window.setTimeout(() => {
          if (window.location.search === beforeSearch) {
            window.history.replaceState(null, '', buildQueryUrl(mediaId, mediaType, null));
          }
        }, 80);
      } else {
        window.history.replaceState(null, '', buildQueryUrl(mediaId, mediaType, null));
      }
    }
  }, []);

  // Load genre lists once on mount
  useEffect(() => {
    async function initGenres() {
      try {
        setLoading(true);
        const [movieGenreData, tvGenreData] = await Promise.all([
          movieService.getGenres('movie'),
          movieService.getGenres('tv'),
        ]);
        setMovieGenres(movieGenreData.genres || []);
        setTvGenres(tvGenreData.genres || []);
        setError(null);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'An error occurred while fetching data.');
      } finally {
        setLoading(false);
      }
    }
    initGenres();
  }, []);

  // Handle category switching cleanly
  const handleCategoryChange = useCallback((category: MediaCategory) => {
    setActiveCategory(category);
    setPopularGenre(null);
    setTopRatedGenre(null);
    setPopularPage(1);
    setTopRatedPage(1);
  }, []);

  // Fetch Trending for active category
  useEffect(() => {
    let active = true;
    async function loadTrending() {
      try {
        setLoadingTrending(true);
        const data = await movieService.getTrendingByCategory(activeCategory);
        if (!active) return;
        const items: Movie[] = data.results || [];
        // Prefer an item with a backdrop for the Hero banner
        const heroIdx = items.findIndex((item) => Boolean(item.backdrop_path));
        if (heroIdx > 0) {
          const [heroItem] = items.splice(heroIdx, 1);
          items.unshift(heroItem);
        }
        setTrending(items);
        setError(null);
      } catch (err) {
        console.error(err);
        if (active) {
          setError(err instanceof Error ? err.message : 'An error occurred while fetching data.');
        }
      } finally {
        if (active) setLoadingTrending(false);
      }
    }
    loadTrending();
    return () => {
      active = false;
    };
  }, [activeCategory]);

  // Prevent dual scrollbars when modals are open
  useEffect(() => {
    if (selectedMovie || selectedPerson || showLogin) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [selectedMovie, selectedPerson, showLogin]);

  // Fetch Popular for active category + sub-genre
  useEffect(() => {
    let active = true;
    async function updatePopular() {
      try {
        setLoadingPopular(true);
        const extraParams: Record<string, string> = {
          sort_by: 'popularity.desc',
          page: popularPage.toString(),
        };
        if (popularGenre !== null) {
          extraParams.with_genres = popularGenre.toString();
        }
        const data = await movieService.discoverByCategory(activeCategory, extraParams);
        if (!active) return;

        if (popularPage === 1) {
          setPopular(data.results || []);
        } else {
          setPopular((prev) => {
            const existingIds = new Set(prev.map((m) => `${m.media_type || 'movie'}-${m.id}`));
            const newItems = (data.results || []).filter(
              (m: Movie) => !existingIds.has(`${m.media_type || 'movie'}-${m.id}`)
            );
            return [...prev, ...newItems];
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingPopular(false);
      }
    }
    updatePopular();
    return () => {
      active = false;
    };
  }, [activeCategory, popularGenre, popularPage]);

  useEffect(() => {
    setPopularPage(1);
  }, [popularGenre]);

  // Fetch Critically Acclaimed for active category + sub-genre
  useEffect(() => {
    let active = true;
    async function updateTopRated() {
      try {
        setLoadingTopRated(true);
        const cfg = getCategoryConfig(activeCategory);
        const extraParams: Record<string, string> = {
          sort_by: 'vote_average.desc',
          'vote_count.gte': cfg.minAcclaimedVotes.toString(),
          page: topRatedPage.toString(),
        };
        if (topRatedGenre !== null) {
          extraParams.with_genres = topRatedGenre.toString();
        }
        const data = await movieService.discoverByCategory(activeCategory, extraParams);
        if (!active) return;

        if (topRatedPage === 1) {
          setTopRated(data.results || []);
        } else {
          setTopRated((prev) => {
            const existingIds = new Set(prev.map((m) => `${m.media_type || 'movie'}-${m.id}`));
            const newItems = (data.results || []).filter(
              (m: Movie) => !existingIds.has(`${m.media_type || 'movie'}-${m.id}`)
            );
            return [...prev, ...newItems];
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingTopRated(false);
      }
    }
    updateTopRated();
    return () => {
      active = false;
    };
  }, [activeCategory, topRatedGenre, topRatedPage]);

  useEffect(() => {
    setTopRatedPage(1);
  }, [topRatedGenre]);

  // Listen to watchlist updates
  useEffect(() => {
    if (!user) {
      setWatchlist([]);
      return;
    }

    const q = query(
      collection(db, 'users', user.uid, 'watchlist'),
      orderBy('addedAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: Movie[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          ...data,
          media_type: data.media_type || 'movie',
          genre_ids: data.genre_ids || [],
        } as Movie);
      });
      setWatchlist(items);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSearch = useCallback((queryStr: string) => {
    setSearchQuery(queryStr);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!queryStr.trim()) {
      searchRequestIdRef.current += 1;
      setSearchResults(null);
      setSearchTab('all');
      return;
    }

    setCurrentView('home');
    const requestId = ++searchRequestIdRef.current;

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const data = await movieService.searchMulti(queryStr.trim());
        if (requestId !== searchRequestIdRef.current) return;
        setSearchResults({
          titles: data.results || [],
          people: data.people || [],
          topResultType: data.topResultType || 'title',
        });
        setSearchTab('all');
      } catch (err) {
        console.error(err);
      }
    }, 350);
  }, []);

  if (error) {
    return (
      <div className="relative flex flex-col items-center justify-center min-h-screen bg-[#050505] text-white p-6 leading-relaxed overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] mesh-indigo" />
          <div className="absolute bottom-[-50px] right-[-50px] w-[400px] h-[400px] mesh-rose" />
        </div>

        <div className="relative z-10 flex flex-col items-center max-w-lg w-full">
          <div className="w-20 h-20 bg-indigo-500/15 rounded-3xl flex items-center justify-center mb-8 border border-indigo-400/30 glass">
            <AlertCircle className="w-10 h-10 text-indigo-300" />
          </div>

          <h2 className="text-3xl font-bold mb-4 font-display tracking-tight text-white">API Key Required</h2>
          <p className="text-white/75 text-center mb-10 text-base">
            To explore the cinematic library, you need to provide a TMDB API Access Token.
          </p>

          <div className="w-full p-8 glass rounded-3xl border-white/15 shadow-2xl">
            <p className="font-bold text-indigo-300 mb-6 uppercase tracking-[0.2em] text-xs">Setup Guide</p>
            <ol className="space-y-6 text-sm">
              <li className="flex gap-4">
                <span className="flex-none w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">1</span>
                <p className="text-white/80">Go to <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener noreferrer" className="text-indigo-300 hover:underline">TMDB API Settings</a> and get your API Key.</p>
              </li>
              <li className="flex gap-4">
                <span className="flex-none w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">2</span>
                <p className="text-white/80">Open the <b>Secrets</b> panel (gear icon) in the AI Studio sidebar.</p>
              </li>
              <li className="flex gap-4">
                <span className="flex-none w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">3</span>
                <p className="text-white/80">Add a secret with name <code className="px-2 py-1 bg-white/10 rounded text-indigo-300 font-mono text-xs">VITE_TMDB_API_KEY</code> and paste your key.</p>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full mt-10 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] cursor-pointer"
            >
              Refresh Application
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] relative overflow-x-clip">
        <Navbar onSearch={() => {}} onHome={() => {}} />
        <HeroSkeleton />
        <div className="relative z-10 px-6 lg:px-12 py-20 lg:-mt-20 space-y-28">
          <section>
            <div className="flex items-baseline gap-3 mb-12 bg-white/5 w-64 h-10 rounded animate-pulse" />
            <MovieListSkeleton />
          </section>
          <section>
            <div className="flex items-baseline gap-3 mb-12 bg-white/5 w-64 h-10 rounded animate-pulse" />
            <MovieListSkeleton />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] relative overflow-x-clip">
      {/* Background Mesh Gradients */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] mesh-indigo" />
        <div className="absolute bottom-[-50px] right-[-50px] w-[400px] h-[400px] mesh-rose" />
      </div>

      <Navbar
        searchQuery={searchQuery}
        activeView={currentView}
        onSearch={handleSearch}
        onHome={() => {
          setSearchQuery('');
          setSearchResults(null);
          setCurrentView('home');
        }}
        onWatchlistToggle={() => {
          setSearchQuery('');
          setSearchResults(null);
          setCurrentView(currentView === 'watchlist' ? 'home' : 'watchlist');
        }}
        onLoginClick={() => setShowLogin(true)}
        onProfileClick={() => {
          setSearchQuery('');
          setSearchResults(null);
          setCurrentView(currentView === 'profile' ? 'home' : 'profile');
        }}
        onAdvancedSearchClick={() => {
          setSearchQuery('');
          setSearchResults(null);
          setCurrentView(currentView === 'search' ? 'home' : 'search');
        }}
        bottomBar={
          currentView === 'home' && !searchResults ? (
            <CategoryBar
              activeCategory={activeCategory}
              onChange={handleCategoryChange}
              layoutId="home-category-indicator"
            />
          ) : undefined
        }
      />

      <AnimatePresence mode="wait">
        {currentView === 'profile' ? (
          <div key="profile-view">
            <Suspense fallback={null}>
              <ProfilePage
                watchlist={watchlist}
                onSelectMovie={openMovie}
                onClose={() => setCurrentView('home')}
                onOpenWatchlist={() => setCurrentView('watchlist')}
              />
            </Suspense>
          </div>
        ) : currentView === 'watchlist' ? (
          <motion.div
            key="watchlist-view"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="pt-24 sm:pt-32 px-4 sm:px-6 lg:px-12 pb-20 min-h-screen max-w-[1600px] mx-auto"
          >
            <div className="flex items-center justify-between gap-4 mb-8 sm:mb-12">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="p-2.5 sm:p-3 bg-indigo-500/15 rounded-2xl border border-indigo-400/30">
                  <Bookmark className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-400 fill-indigo-400" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-4xl font-bold font-display uppercase tracking-tighter text-white">
                    My <span className="text-brand-accent italic">Watchlist</span>
                  </h2>
                  <p className="text-white/65 text-xs font-bold uppercase tracking-widest mt-1">
                    {watchlist.length} {watchlist.length === 1 ? 'title' : 'titles'} saved
                  </p>
                </div>
              </div>
            </div>

            {watchlist.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 md:gap-8">
                {watchlist.map((movie) => (
                  <MovieCard
                    key={`${movie.media_type || 'movie'}-${movie.id}`}
                    movie={movie}
                    onClick={openMovie}
                    fullWidth
                    showMediaType
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-28 sm:py-40 text-center">
                <Bookmark className="w-16 h-16 mb-6 stroke-1 text-white/35" />
                <p className="text-lg sm:text-xl font-normal text-white/75">Your watchlist is currently empty.</p>
                <button
                  type="button"
                  onClick={() => setCurrentView('home')}
                  className="mt-6 text-indigo-300 hover:underline text-sm font-bold uppercase tracking-widest cursor-pointer"
                >
                  Discover Titles
                </button>
              </div>
            )}
          </motion.div>
        ) : currentView === 'privacy' ? (
          <Suspense fallback={null} key="privacy"><PrivacyPolicy /></Suspense>
        ) : currentView === 'terms' ? (
          <Suspense fallback={null} key="terms"><TermsOfService /></Suspense>
        ) : currentView === 'search' ? (
          <Suspense fallback={null} key="search">
            <AdvancedSearch
              activeCategory={activeCategory}
              onCategoryChange={handleCategoryChange}
              onSelectMovie={openMovie}
              movieGenres={movieGenres}
              tvGenres={tvGenres}
            />
          </Suspense>
        ) : searchResults ? (
          <motion.div
            key="search-results"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="pt-24 sm:pt-32 px-4 sm:px-6 lg:px-12 pb-20 max-w-[1600px] mx-auto"
          >
            <div className="mb-8 sm:mb-10 space-y-4">
              <h2 className="text-2xl sm:text-4xl font-bold font-display tracking-tight text-white">
                Search <span className="text-white/65 font-normal">Results</span>
              </h2>

              <div
                role="tablist"
                aria-label="Filter search results"
                className="flex items-center gap-6 sm:gap-8 border-b border-white/10 overflow-x-auto no-scrollbar"
              >
                {(
                  [
                    {
                      id: 'all',
                      label: 'All',
                      count: searchResults.titles.length + searchResults.people.length,
                    },
                    { id: 'titles', label: 'Movies & Series', count: searchResults.titles.length },
                    { id: 'people', label: 'Cast & Crew', count: searchResults.people.length },
                  ] as const
                ).map((tab) => {
                  const isActive = searchTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSearchTab(tab.id)}
                      className={`relative shrink-0 whitespace-nowrap py-3 text-[13px] sm:text-sm tracking-[0.01em] transition-colors cursor-pointer focus:outline-none focus-visible:text-white ${
                        isActive ? 'text-white font-semibold' : 'text-white/70 hover:text-white font-medium'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className="ml-2 text-xs text-slate-400 tabular-nums">{tab.count}</span>
                      {isActive && (
                        <motion.span
                          layoutId="search-tab-indicator"
                          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                          className="absolute left-0 right-0 bottom-0 h-[2px] bg-indigo-400 rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const showPeople = searchTab === 'all' || searchTab === 'people';
              const showTitles = searchTab === 'all' || searchTab === 'titles';
              const visiblePeople =
                searchTab === 'all' ? searchResults.people.slice(0, 6) : searchResults.people;

              const peopleSection =
                showPeople && visiblePeople.length > 0 ? (
                  <section key="people-section" className="space-y-5">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Cast &amp; Crew
                      </h3>
                      {searchTab === 'all' && searchResults.people.length > 6 && (
                        <button
                          type="button"
                          onClick={() => setSearchTab('people')}
                          className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer"
                        >
                          View all {searchResults.people.length} people
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                      {visiblePeople.map((person) => (
                        <PersonSearchCard key={person.id} person={person} onClick={openPerson} />
                      ))}
                    </div>
                  </section>
                ) : null;

              const titlesSection =
                showTitles && searchResults.titles.length > 0 ? (
                  <section key="titles-section" className="space-y-5">
                    {searchTab === 'all' && (
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Movies &amp; Series
                      </h3>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 md:gap-8">
                      {searchResults.titles.map((movie) => (
                        <MovieCard
                          key={`${movie.media_type || 'movie'}-${movie.id}`}
                          movie={movie}
                          onClick={openMovie}
                          fullWidth
                          showMediaType
                        />
                      ))}
                    </div>
                  </section>
                ) : null;

              const sections =
                searchTab === 'all' && searchResults.topResultType === 'person'
                  ? [peopleSection, titlesSection].filter(Boolean)
                  : [titlesSection, peopleSection].filter(Boolean);

              if (sections.length === 0) {
                return (
                  <div className="text-center py-28 sm:py-40">
                    <p className="text-white/75 text-lg sm:text-xl font-normal">
                      {searchTab === 'people'
                        ? 'No actors or crew found matching your request.'
                        : searchTab === 'titles'
                          ? 'No movies or series found matching your request.'
                          : 'No titles, actors, or crew found matching your request.'}
                    </p>
                  </div>
                );
              }

              return <div className="space-y-12">{sections}</div>;
            })()}
          </motion.div>
        ) : (
          <motion.div
            key="home-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {loadingTrending && trending.length === 0 ? (
              <HeroSkeleton />
            ) : trending[0] ? (
              <Hero movie={trending[0]} onDetails={openMovie} />
            ) : null}

            <div className="relative z-10 px-4 sm:px-6 lg:px-12 py-12 sm:py-20 lg:-mt-16 space-y-16 sm:space-y-28">
              <Section
                title="Trending"
                subtitle={categoryConfig.label}
                movies={trending.slice(1)}
                onSelect={openMovie}
                isLoading={loadingTrending && trending.length === 0}
              />
              <Section
                title="Popular"
                subtitle={categoryConfig.label}
                movies={popular}
                onSelect={openMovie}
                genres={currentGenres}
                selectedGenre={popularGenre}
                onGenreChange={setPopularGenre}
                onLoadMore={() => setPopularPage((p) => p + 1)}
                isLoadingMore={loadingPopular}
              />
              <Section
                title="Critically"
                subtitle="Acclaimed"
                movies={topRated}
                onSelect={openMovie}
                genres={currentGenres}
                selectedGenre={topRatedGenre}
                onGenreChange={setTopRatedGenre}
                onLoadMore={() => setTopRatedPage((p) => p + 1)}
                isLoadingMore={loadingTopRated}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedMovie && (
          <Suspense fallback={null}>
            <MovieDetails
              movie={selectedMovie}
              onClose={closeMovie}
              onSelectMovie={openMovie}
              onSelectPerson={openPerson}
              onAuthRequired={() => setShowLogin(true)}
              disableEscape={Boolean(selectedPerson)}
            />
          </Suspense>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedPerson && (
          <Suspense fallback={null}>
            <PersonDetails
              personId={selectedPerson.id}
              initialName={selectedPerson.name}
              initialProfilePath={selectedPerson.profile_path}
              onClose={closePerson}
              onSelectMovie={openMovie}
            />
          </Suspense>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
      </Suspense>

      <footer className="mt-20 border-t border-white/10 py-12 px-6 lg:px-12 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex flex-col items-center md:items-start gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="w-7 h-7 rounded-lg" />
            <span className="text-xl font-bold tracking-tighter uppercase font-display text-white">
              Ciné<span className="text-brand-accent">phile</span>
            </span>
          </div>
          <p className="text-brand-secondary text-xs font-medium tracking-widest uppercase text-center md:text-left">
            Powered by TMDB API • University Project Prototype
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-xs tracking-widest font-bold uppercase text-brand-secondary">
          <button type="button" onClick={() => setCurrentView('privacy')} className="hover:text-white transition-colors cursor-pointer">Privacy Policy</button>
          <button type="button" onClick={() => setCurrentView('terms')} className="hover:text-white transition-colors cursor-pointer">Terms of Service</button>
        </div>
      </footer>
    </div>
  );
}

interface SectionProps {
  title: string;
  subtitle: string;
  movies: Movie[];
  onSelect: (m: Movie) => void;
  genres?: { id: number; name: string }[];
  selectedGenre?: number | null;
  onGenreChange?: (id: number | null) => void;
  onLoadMore?: () => void;
  isLoading?: boolean;
  isLoadingMore?: boolean;
}

function Section({
  title,
  subtitle,
  movies,
  onSelect,
  genres,
  selectedGenre,
  onGenreChange,
  onLoadMore,
  isLoading,
  isLoadingMore,
}: SectionProps) {
  const sortedGenres = genres
    ? [...genres].sort((a, b) => a.name.localeCompare(b.name))
    : undefined;

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 mb-6 sm:mb-12">
        <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3">
          <h2 className="text-2xl sm:text-3xl font-bold font-display uppercase tracking-tight text-white">{title}</h2>
          <span className="text-xs sm:text-sm font-semibold italic text-brand-accent uppercase tracking-widest">{subtitle}</span>
        </div>

        {sortedGenres && onGenreChange && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <CustomDropdown
              label="Filter By"
              options={[
                { id: '', label: 'All Genres' },
                ...sortedGenres.map((g) => ({ id: g.id, label: g.name })),
              ]}
              value={selectedGenre || ''}
              onChange={(val) => onGenreChange(val === '' ? null : val)}
              className="w-full sm:w-auto sm:min-w-[160px]"
            />
          </div>
        )}
      </div>
      {isLoading ? (
        <MovieListSkeleton />
      ) : (
        <HorizontalScroller
          ariaLabel={`${title} ${subtitle}`}
          className="gap-4 sm:gap-8 pb-10 px-1 sm:px-0"
        >
          {movies.map((movie) => (
            <MovieCard key={`${movie.media_type || 'movie'}-${movie.id}`} movie={movie} onClick={onSelect} />
          ))}
          {onLoadMore && movies.length > 0 && (
            <div className="flex-none w-36 sm:w-44 md:w-52 flex items-center justify-center pt-8 pb-16">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={isLoadingMore}
                className="px-6 py-3 rounded-full border border-white/25 bg-white/[0.07] hover:bg-white/15 active:scale-95 transition-all flex flex-col items-center gap-2 group disabled:opacity-50 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full border-2 border-dashed border-white/60 group-hover:border-white group-hover:rotate-180 transition-all duration-500" />
                <span className="text-xs font-bold uppercase tracking-widest text-white/85 group-hover:text-white">
                  {isLoadingMore ? 'Loading...' : 'Load More'}
                </span>
              </button>
            </div>
          )}
        </HorizontalScroller>
      )}
    </section>
  );
}
