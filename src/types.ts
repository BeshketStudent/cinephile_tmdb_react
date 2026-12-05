export type MediaType = 'movie' | 'tv';

export type MediaCategory =
  | 'movies'
  | 'series'
  | 'animated-films'
  | 'animated-series'
  | 'documentaries';

export interface CategoryConfig {
  id: MediaCategory;
  label: string;
  mediaType: MediaType;
  badgeLabel: string;
  baseDiscoverParams: Record<string, string>;
  excludedGenreIds: number[];
  minAcclaimedVotes: number;
}

export interface Movie {
  id: number;
  title: string;
  overview: string;
  poster_path: string;
  backdrop_path: string;
  release_date: string;
  vote_average: number;
  vote_count?: number;
  genre_ids: number[];
  media_type?: MediaType;
}

export interface MovieDetails extends Movie {
  runtime: number;
  genres: { id: number; name: string }[];
  tagline: string;
  status: string;
  budget?: number;
  revenue?: number;
  production_countries?: { name: string }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  created_by?: { id: number; name: string; profile_path: string | null }[];
}

export interface Cast {
  id: number;
  name: string;
  character: string;
  profile_path: string;
}

export interface Crew {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string;
  profile_path: string | null;
  popularity: number;
}

export interface PersonMovieCredit extends Movie {
  character?: string;
  job?: string;
  department?: string;
  popularity?: number;
  vote_count?: number;
}

export interface PersonSearchResult {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  known_for: string[];
}
