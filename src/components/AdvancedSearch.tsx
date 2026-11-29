import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { Filter, Star, Calendar, Minus, Plus, ChevronDown, RotateCcw } from 'lucide-react';
import { MediaCategory, Movie } from '../types';
import { getCategoryConfig, movieService } from '../services/movieService';
import MovieCard from './MovieCard';
import CategoryBar from './CategoryBar';
import { MovieGridSkeleton } from './Skeletons';
import * as Slider from '@radix-ui/react-slider';

// Module-level cache to preserve state when component unmounts
const searchCache = {
  category: 'movies' as MediaCategory,
  results: [] as Movie[],
  yearRange: [1888, new Date().getFullYear()],
  ratingFrom: '',
  ratingTo: '',
  selectedGenres: [] as number[],
  page: 1,
  hasMore: true,
  lastScroll: 0
};
let isCacheValid = false;

interface AdvancedSearchProps {
  activeCategory: MediaCategory;
  onCategoryChange: (category: MediaCategory) => void;
  onSelectMovie: (movie: Movie) => void;
  movieGenres: { id: number; name: string }[];
  tvGenres: { id: number; name: string }[];
}

const RatingInput = ({ value, onChange, placeholder }: { value: string, onChange: (v: string) => void, placeholder: string }) => {
  const handleInc = () => {
    let num = parseFloat(value || '0');
    if (isNaN(num)) num = 0;
    onChange(Math.min(10, num + 1).toFixed(1));
  };
  const handleDec = () => {
    let num = parseFloat(value || '0');
    if (isNaN(num)) num = 0;
    onChange(Math.max(0, num - 1).toFixed(1));
  };

  return (
    <div className="relative flex items-stretch w-full min-h-[40px] bg-black/50 border border-white/15 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-400/50 focus-within:border-indigo-400 transition-all text-sm font-sans text-white">
      <button
        type="button"
        onClick={handleDec}
        aria-label="Decrease rating"
        className="px-3 bg-white/[0.07] hover:bg-white/15 active:bg-white/20 text-white/75 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input 
        type="number" 
        inputMode="decimal"
        placeholder={placeholder} 
        min="0" max="10" step="0.1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent px-1 py-2 text-center text-white focus:outline-none placeholder:text-white/50"
      />
      <button
        type="button"
        onClick={handleInc}
        aria-label="Increase rating"
        className="px-3 bg-white/[0.07] hover:bg-white/15 active:bg-white/20 text-white/75 hover:text-white transition-colors flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default function AdvancedSearch({
  activeCategory,
  onCategoryChange,
  onSelectMovie,
  movieGenres,
  tvGenres,
}: AdvancedSearchProps) {
  const sameCachedCategory = isCacheValid && searchCache.category === activeCategory;
  const [results, setResults] = useState<Movie[]>(sameCachedCategory ? searchCache.results : []);
  const [loading, setLoading] = useState(!sameCachedCategory);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const loadingRef = React.useRef(loading);
  const hasMoreRef = React.useRef(sameCachedCategory ? searchCache.hasMore : true);
  
  const currentYear = new Date().getFullYear();
  const [yearRange, setYearRange] = useState(sameCachedCategory ? searchCache.yearRange : [1888, currentYear]);
  const [ratingFrom, setRatingFrom] = useState(sameCachedCategory ? searchCache.ratingFrom : '');
  const [ratingTo, setRatingTo] = useState(sameCachedCategory ? searchCache.ratingTo : '');
  const [selectedGenres, setSelectedGenres] = useState<number[]>(sameCachedCategory ? searchCache.selectedGenres : []);
  const [page, setPage] = useState(sameCachedCategory ? searchCache.page : 1);
  const [hasMore, setHasMore] = useState(sameCachedCategory ? searchCache.hasMore : true);
  
  const initialMount = React.useRef(true);
  const prevCategoryRef = React.useRef<MediaCategory>(activeCategory);

  const categoryConfig = getCategoryConfig(activeCategory);

  const availableGenres = useMemo(() => {
    const source = categoryConfig.mediaType === 'tv' ? tvGenres : movieGenres;
    return source
      .filter((g) => !categoryConfig.excludedGenreIds.includes(g.id))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [categoryConfig, movieGenres, tvGenres]);

  const activeFilterCount =
    (yearRange[0] !== 1888 || yearRange[1] !== currentYear ? 1 : 0) +
    (ratingFrom || ratingTo ? 1 : 0) +
    selectedGenres.length;

  const resetFilters = () => {
    setYearRange([1888, currentYear]);
    setRatingFrom('');
    setRatingTo('');
    setSelectedGenres([]);
    setPage(1);
  };

  // Reset selected genres and pagination when category changes
  useEffect(() => {
    if (prevCategoryRef.current !== activeCategory) {
      prevCategoryRef.current = activeCategory;
      setSelectedGenres([]);
      setPage(1);
      setResults([]);
      setHasMore(true);
      hasMoreRef.current = true;
    }
  }, [activeCategory]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  // Restore scroll
  useEffect(() => {
    if (sameCachedCategory) {
      setTimeout(() => {
        window.scrollTo(0, searchCache.lastScroll);
      }, 50);
    }
    
    const handleScroll = () => {
      searchCache.lastScroll = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sameCachedCategory]);

  // Update Cache
  useEffect(() => {
    searchCache.category = activeCategory;
    searchCache.results = results;
    searchCache.yearRange = yearRange;
    searchCache.ratingFrom = ratingFrom;
    searchCache.ratingTo = ratingTo;
    searchCache.selectedGenres = selectedGenres;
    searchCache.page = page;
    searchCache.hasMore = hasMore;
    isCacheValid = true;
  }, [activeCategory, results, yearRange, ratingFrom, ratingTo, selectedGenres, page, hasMore]);

  const toggleGenre = (id: number) => {
    setSelectedGenres(prev => 
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
    setPage(1);
  };

  const fetchMedia = useCallback(async (
    cat: MediaCategory,
    targetPage: number, 
    range: number[], 
    rFrom: string, 
    rTo: string, 
    genreIds: number[]
  ) => {
    loadingRef.current = true;
    setLoading(true);
    try {
      const cfg = getCategoryConfig(cat);
      const datePrefix = cfg.mediaType === 'tv' ? 'first_air_date' : 'primary_release_date';
      const params: Record<string, string> = {
        page: targetPage.toString(),
        sort_by: 'popularity.desc',
        [`${datePrefix}.gte`]: `${range[0]}-01-01`,
        [`${datePrefix}.lte`]: `${range[1]}-12-31`,
      };
      
      if (rFrom) params['vote_average.gte'] = rFrom;
      if (rTo) params['vote_average.lte'] = rTo;
      if (genreIds.length > 0) params['with_genres'] = genreIds.join(',');

      const data = await movieService.discoverByCategory(cat, params);
      
      if (targetPage > 1) {
        setResults(prev => {
          const existingIds = new Set(prev.map(m => `${m.media_type || 'movie'}-${m.id}`));
          const newItems = data.results.filter((m: Movie) => !existingIds.has(`${m.media_type || 'movie'}-${m.id}`));
          return [...prev, ...newItems];
        });
      } else {
        setResults(data.results);
      }
      
      const more = data.page < data.total_pages;
      hasMoreRef.current = more;
      setHasMore(more);
    } catch (err) {
      console.error(err);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialMount.current) {
      initialMount.current = false;
      if (sameCachedCategory && results.length > 0) return;
    }

    const timeout = setTimeout(() => {
      fetchMedia(activeCategory, page, yearRange, ratingFrom, ratingTo, selectedGenres);
    }, page > 1 ? 0 : 400);

    return () => clearTimeout(timeout);
  }, [activeCategory, page, yearRange, ratingFrom, ratingTo, selectedGenres, fetchMedia]);

  // Infinite Scroll Observer using callback ref
  const observer = React.useRef<IntersectionObserver | null>(null);
  const observerTarget = useCallback((node: HTMLDivElement | null) => {
    if (observer.current) observer.current.disconnect();
    
    if (node) {
      observer.current = new IntersectionObserver(
        entries => {
          if (entries[0].isIntersecting && hasMoreRef.current && !loadingRef.current) {
            loadingRef.current = true;
            setPage(p => p + 1);
          }
        },
        { rootMargin: '500px 0px', threshold: 0 }
      );
      observer.current.observe(node);
    }
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pt-24 sm:pt-28 px-4 sm:px-6 lg:px-8 pb-20 min-h-screen"
    >
      <div className="max-w-[1600px] mx-auto space-y-6 sm:space-y-8">
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white font-display">
              Discover <span className="text-white/65 font-normal">{categoryConfig.label}</span>
            </h1>
            {activeFilterCount > 0 && (
              <span className="text-xs sm:text-sm text-white/65 font-medium tabular-nums">
                {activeFilterCount} active {activeFilterCount === 1 ? 'filter' : 'filters'}
              </span>
            )}
          </div>
          <div className="border-b border-white/10">
            <CategoryBar
              activeCategory={activeCategory}
              onChange={onCategoryChange}
              layoutId="discover-category-indicator"
            />
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          {/* Filters Side Panel — Collapsible on mobile, sticky sidebar on desktop (lg+) */}
          <aside className="w-full lg:w-80 flex-shrink-0 glass-card rounded-2xl sm:rounded-3xl h-fit lg:sticky lg:top-28 overflow-hidden">
            {/* Mobile Collapsible Toggle Header */}
            <div className="flex items-center justify-between gap-2 p-4 sm:p-5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(prev => !prev)}
                aria-expanded={mobileFiltersOpen}
                className="flex-1 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Filter className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="text-base font-bold tracking-tight text-white">Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-indigo-600 text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-white/75 transition-transform duration-200 ${
                    mobileFiltersOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-indigo-300 transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Filter Body: toggled on mobile, always visible on desktop */}
            <div className={`${mobileFiltersOpen ? 'block border-t border-white/15' : 'hidden'} lg:block p-5 sm:p-6 space-y-7`}>
              <div className="hidden lg:flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-3">
                  <Filter className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-xl font-bold tracking-tight text-white">Filters</h2>
                </div>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-indigo-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {/* Year Range */}
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs sm:text-sm text-white/75 font-bold uppercase tracking-widest">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-400" />
                    <span>{categoryConfig.mediaType === 'tv' ? 'Air Year' : 'Release Year'}</span>
                  </div>
                  <span className="text-white font-sans tracking-normal">{yearRange[0]} - {yearRange[1]}</span>
                </div>
                <div className="px-3 pt-4 pb-2">
                  <Slider.Root
                    className="relative flex items-center w-full h-2 touch-none select-none"
                    value={yearRange}
                    onValueChange={(val) => setYearRange(val)}
                    onValueCommit={() => setPage(1)}
                    min={1888}
                    max={currentYear}
                    step={1}
                    minStepsBetweenThumbs={1}
                  >
                    <Slider.Track className="relative h-1.5 w-full grow rounded-full bg-white/15 overflow-hidden">
                      <Slider.Range className="absolute h-full bg-indigo-500" />
                    </Slider.Track>
                    <Slider.Thumb
                      className="block w-5 h-5 bg-white border-[3px] border-indigo-500 rounded-full cursor-grab focus:outline-none focus:ring-4 focus:ring-indigo-400/40 transition-shadow outline-none shadow-sm"
                      aria-label="Min year"
                    />
                    <Slider.Thumb
                      className="block w-5 h-5 bg-white border-[3px] border-indigo-500 rounded-full cursor-grab focus:outline-none focus:ring-4 focus:ring-indigo-400/40 transition-shadow outline-none shadow-sm"
                      aria-label="Max year"
                    />
                  </Slider.Root>
                </div>
              </div>

              {/* Rating Range */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-white/75 font-bold uppercase tracking-widest">
                  <Star className="w-4 h-4 text-indigo-400" />
                  <span>User Rating</span>
                </div>
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <RatingInput 
                    value={ratingFrom}
                    onChange={(val) => { setRatingFrom(val); setPage(1); }}
                    placeholder="0.0"
                  />
                  <span className="text-white/65 font-sans font-bold">-</span>
                  <RatingInput 
                    value={ratingTo}
                    onChange={(val) => { setRatingTo(val); setPage(1); }}
                    placeholder="10.0"
                  />
                </div>
              </div>

              {/* Genres */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs sm:text-sm text-white/75 font-bold uppercase tracking-widest">
                  <span>Genres</span>
                  {selectedGenres.length > 0 && (
                    <span className="text-xs font-sans normal-case tracking-normal text-indigo-300">
                      {selectedGenres.length} selected
                    </span>
                  )}
                </div>
                <div className="max-h-52 overflow-y-auto pr-1 rounded-xl custom-scrollbar border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex flex-wrap gap-2">
                    {availableGenres.map(genre => (
                      <button
                        type="button"
                        key={genre.id}
                        onClick={() => toggleGenre(genre.id)}
                        className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
                          selectedGenres.includes(genre.id)
                            ? 'bg-indigo-600 text-white border-indigo-400/60 shadow-lg shadow-indigo-600/20'
                            : 'bg-white/[0.07] text-white/80 border-white/10 hover:bg-white/15 hover:text-white'
                        }`}
                      >
                        {genre.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>

          {/* Results Area */}
          <div className="flex-1 min-w-0 [overflow-anchor:none]">
            {loading && page === 1 ? (
              <MovieGridSkeleton />
            ) : results.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 [overflow-anchor:none]">
                {results.map((movie) => (
                  <MovieCard key={`${movie.media_type || 'movie'}-${movie.id}`} movie={movie} onClick={onSelectMovie} fullWidth />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <Filter className="w-12 h-12 text-white/30 mb-4" />
                <p className="text-lg sm:text-xl text-white/75 font-medium tracking-tight">
                  No {categoryConfig.label.toLowerCase()} found matching your filters
                </p>
                <button 
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 text-sm text-indigo-300 hover:text-indigo-200 font-semibold cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            )}

            {results.length > 0 && (
              <div ref={observerTarget} className="mt-12 h-20 w-full flex items-center justify-center [overflow-anchor:none]">
                {loading && hasMore && (
                  <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin glow-border" />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
