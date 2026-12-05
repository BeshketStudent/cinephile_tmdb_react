/// <reference types="vite/client" />
import { CategoryConfig, MediaCategory, MediaType, Movie, PersonSearchResult } from '../types';

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

export const MEDIA_CATEGORIES: CategoryConfig[] = [
  {
    id: 'movies',
    label: 'Movies',
    mediaType: 'movie',
    badgeLabel: 'Feature Film',
    baseDiscoverParams: { without_genres: '16,99' },
    excludedGenreIds: [16, 99],
    minAcclaimedVotes: 500,
  },
  {
    id: 'series',
    label: 'TV Series',
    mediaType: 'tv',
    badgeLabel: 'TV Series',
    baseDiscoverParams: { without_genres: '16,99' },
    excludedGenreIds: [16, 99],
    minAcclaimedVotes: 200,
  },
  {
    id: 'animated-films',
    label: 'Animated Films',
    mediaType: 'movie',
    badgeLabel: 'Animated Film',
    baseDiscoverParams: { with_genres: '16' },
    excludedGenreIds: [16],
    minAcclaimedVotes: 300,
  },
  {
    id: 'animated-series',
    label: 'Animated Series',
    mediaType: 'tv',
    badgeLabel: 'Animated Series',
    baseDiscoverParams: { with_genres: '16' },
    excludedGenreIds: [16],
    minAcclaimedVotes: 100,
  },
  {
    id: 'documentaries',
    label: 'Documentaries',
    mediaType: 'movie',
    badgeLabel: 'Documentary',
    baseDiscoverParams: { with_genres: '99' },
    excludedGenreIds: [99],
    minAcclaimedVotes: 50,
  },
];

export function getCategoryConfig(category: MediaCategory): CategoryConfig {
  return MEDIA_CATEGORIES.find((c) => c.id === category) || MEDIA_CATEGORIES[0];
}

export function getMediaBadgeLabel(item: {
  media_type?: MediaType;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
}): string {
  const genreIds =
    item.genres && item.genres.length > 0
      ? item.genres.map((g) => g.id)
      : item.genre_ids || [];

  const isAnimation = genreIds.includes(16);
  const isDocumentary = genreIds.includes(99);

  if (item.media_type === 'tv') {
    if (isAnimation) return 'Animated Series';
    if (isDocumentary) return 'Docuseries';
    return 'TV Series';
  }

  if (isAnimation) return 'Animated Film';
  if (isDocumentary) return 'Documentary';
  return 'Feature Film';
}

export function getMediaDocId(id: number, mediaType: MediaType = 'movie'): string {
  return mediaType === 'tv' ? `tv_${id}` : id.toString();
}

export const getImageUrl = (path: string, size: string = 'original') =>
  path ? `${IMAGE_BASE_URL}/${size}${path}` : '';

export function normalizeMediaItem(raw: any, fallbackMediaType: MediaType = 'movie'): Movie {
  const mediaType: MediaType =
    raw.media_type === 'tv' || raw.media_type === 'movie'
      ? raw.media_type
      : fallbackMediaType;

  const genreIds = Array.isArray(raw.genre_ids)
    ? raw.genre_ids
    : Array.isArray(raw.genres)
      ? raw.genres.map((g: { id: number }) => g.id)
      : [];

  return {
    ...raw,
    id: raw.id,
    title: raw.title || raw.name || 'Untitled',
    overview: raw.overview || '',
    poster_path: raw.poster_path || '',
    backdrop_path: raw.backdrop_path || '',
    release_date: raw.release_date || raw.first_air_date || '',
    vote_average: typeof raw.vote_average === 'number' ? raw.vote_average : 0,
    vote_count: raw.vote_count,
    genre_ids: genreIds,
    media_type: mediaType,
  };
}

function normalizeDetails(raw: any, mediaType: MediaType) {
  const base = normalizeMediaItem(raw, mediaType);
  const tvRuntime =
    Array.isArray(raw.episode_run_time) && raw.episode_run_time.length > 0
      ? raw.episode_run_time[0]
      : raw.last_episode_to_air?.runtime || 0;

  return {
    ...base,
    runtime: mediaType === 'tv' ? tvRuntime : raw.runtime || 0,
    genres: raw.genres || [],
    tagline: raw.tagline || '',
    status: raw.status || '',
    budget: raw.budget,
    revenue: raw.revenue,
    production_countries: raw.production_countries || [],
    number_of_seasons: raw.number_of_seasons,
    number_of_episodes: raw.number_of_episodes,
    created_by: raw.created_by || [],
  };
}

export function mergeDiscoverParams(
  baseParams: Record<string, string>,
  extraParams: Record<string, string> = {}
): Record<string, string> {
  const merged: Record<string, string> = { ...baseParams, ...extraParams };

  if (baseParams.with_genres && extraParams.with_genres) {
    const combined = Array.from(
      new Set([...baseParams.with_genres.split(','), ...extraParams.with_genres.split(',')])
    ).filter(Boolean);
    merged.with_genres = combined.join(',');
  }

  return merged;
}

async function tmdbRequest(endpoint: string, params: Record<string, string> = {}) {
  const tmdbKey = import.meta.env.VITE_TMDB_API_KEY;

  if (!tmdbKey) {
    const error = new Error('VITE_TMDB_API_KEY is not defined. Please add it to the Secrets panel in AI Studio.');
    (error as any).code = 'MISSING_API_KEY';
    throw error;
  }

  const queryParams = new URLSearchParams({
    api_key: tmdbKey,
    language: 'en-US',
    ...params,
  });

  const url = `${BASE_URL}${endpoint}?${queryParams}`;

  if (typeof globalThis.fetch !== 'function') {
    throw new Error('Global fetch API is not available in this environment.');
  }

  const response = await globalThis.fetch(url);
  if (!response.ok) {
    throw new Error(`Movie Database Error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

export const movieService = {
  getTrending: async (page = 1, mediaType: MediaType = 'movie') => {
    const data = await tmdbRequest(`/trending/${mediaType}/day`, { page: page.toString() });
    return {
      ...data,
      results: (data.results || []).map((item: any) => normalizeMediaItem(item, mediaType)),
    };
  },

  getTrendingByCategory: async (category: MediaCategory) => {
    const config = getCategoryConfig(category);

    if (category === 'movies' || category === 'series') {
      const data = await tmdbRequest(`/trending/${config.mediaType}/day`, { page: '1' });
      const filtered = (data.results || [])
        .map((item: any) => normalizeMediaItem(item, config.mediaType))
        .filter(
          (item: Movie) =>
            !config.excludedGenreIds.some((gid) => item.genre_ids.includes(gid))
        );

      if (filtered.length >= 10) {
        return { ...data, results: filtered };
      }

      const fallback = await movieService.discoverByCategory(category, {
        sort_by: 'popularity.desc',
        page: '1',
      });
      const existingIds = new Set(filtered.map((m: Movie) => m.id));
      const extra = fallback.results.filter((m: Movie) => !existingIds.has(m.id));
      return { ...data, results: [...filtered, ...extra].slice(0, 20) };
    }

    const today = new Date().toISOString().split('T')[0];
    const dateKey = config.mediaType === 'tv' ? 'first_air_date.lte' : 'primary_release_date.lte';
    return movieService.discoverByCategory(category, {
      sort_by: 'popularity.desc',
      [dateKey]: today,
      page: '1',
    });
  },

  discoverMedia: async (mediaType: MediaType, params: Record<string, string>) => {
    const data = await tmdbRequest(`/discover/${mediaType}`, params);
    return {
      ...data,
      results: (data.results || []).map((item: any) => normalizeMediaItem(item, mediaType)),
    };
  },

  discoverByCategory: async (category: MediaCategory, extraParams: Record<string, string> = {}) => {
    const config = getCategoryConfig(category);
    const params = mergeDiscoverParams(config.baseDiscoverParams, extraParams);
    return movieService.discoverMedia(config.mediaType, params);
  },

  discoverMovies: async (params: Record<string, string>) =>
    movieService.discoverMedia('movie', params),

  getMediaDetails: async (id: number, mediaType: MediaType = 'movie') => {
    const data = await tmdbRequest(`/${mediaType}/${id}`);
    return normalizeDetails(data, mediaType);
  },

  getMovieDetails: async (id: number) => movieService.getMediaDetails(id, 'movie'),

  getMediaCredits: (id: number, mediaType: MediaType = 'movie') =>
    tmdbRequest(`/${mediaType}/${id}/credits`),

  getMovieCredits: (id: number) => tmdbRequest(`/movie/${id}/credits`),

  getSimilarMedia: async (id: number, mediaType: MediaType = 'movie') => {
    const data = await tmdbRequest(`/${mediaType}/${id}/similar`);
    return {
      ...data,
      results: (data.results || []).map((item: any) => normalizeMediaItem(item, mediaType)),
    };
  },

  getSimilarMovies: async (id: number) => movieService.getSimilarMedia(id, 'movie'),

  getMediaVideos: (id: number, mediaType: MediaType = 'movie') =>
    tmdbRequest(`/${mediaType}/${id}/videos`),

  getMovieVideos: (id: number) => tmdbRequest(`/movie/${id}/videos`),

  searchMulti: async (query: string, page = 1) => {
    const [multiData, personData] = await Promise.all([
      tmdbRequest('/search/multi', { query, page: page.toString() }),
      tmdbRequest('/search/person', { query, page: page.toString() }).catch(() => ({ results: [] })),
    ]);

    const multiResults = multiData.results || [];
    const firstItem = multiResults[0];
    const topResultType: 'title' | 'person' =
      firstItem?.media_type === 'person' ? 'person' : 'title';

    const titles: Movie[] = multiResults
      .filter((item: any) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item: any) => normalizeMediaItem(item, item.media_type));

    const normalizePerson = (raw: any): PersonSearchResult => ({
      id: raw.id,
      name: raw.name || 'Unknown',
      profile_path: raw.profile_path || null,
      known_for_department: raw.known_for_department || 'Film & TV',
      popularity: typeof raw.popularity === 'number' ? raw.popularity : 0,
      known_for: Array.isArray(raw.known_for)
        ? raw.known_for
            .map((k: any) => k.title || k.name)
            .filter(Boolean)
            .slice(0, 2)
        : [],
    });

    const peopleMap = new Map<number, PersonSearchResult>();
    for (const item of multiResults) {
      if (item.media_type === 'person' && !peopleMap.has(item.id)) {
        peopleMap.set(item.id, normalizePerson(item));
      }
    }
    for (const item of personData.results || []) {
      if (!peopleMap.has(item.id)) {
        peopleMap.set(item.id, normalizePerson(item));
      }
    }

    const people = Array.from(peopleMap.values());

    return {
      ...multiData,
      results: titles,
      people,
      topResultType,
    };
  },

  searchMovies: async (query: string, page = 1) => movieService.searchMulti(query, page),

  getGenres: (mediaType: MediaType = 'movie') => tmdbRequest(`/genre/${mediaType}/list`),

  getPersonDetails: (id: number) => tmdbRequest(`/person/${id}`),

  getPersonCombinedCredits: async (id: number) => {
    const data = await tmdbRequest(`/person/${id}/combined_credits`);
    const normalizeCredit = (item: any) => ({
      ...normalizeMediaItem(item, item.media_type === 'tv' ? 'tv' : 'movie'),
      character: item.character,
      job: item.job,
      department: item.department,
      popularity: item.popularity,
    });
    return {
      ...data,
      cast: (data.cast || [])
        .filter((c: any) => c.media_type === 'movie' || c.media_type === 'tv')
        .map(normalizeCredit),
      crew: (data.crew || [])
        .filter((c: any) => c.media_type === 'movie' || c.media_type === 'tv')
        .map(normalizeCredit),
    };
  },

  getPersonMovieCredits: (id: number) => movieService.getPersonCombinedCredits(id),
};
