export type TrackSource = 'catalog' | 'spotify';

export interface Track {
  id: string;
  name: string;
  artist: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  image?: string;
  durationMs: number;
  /** Audio de muestra (solo catálogo). null = no se puede reproducir */
  previewUrl: string | null;
  source: TrackSource;
  /** URI de Spotify (spotify:track:...) */
  uri?: string;
}

export interface Album {
  id: string;
  name: string;
  image: string;
  artistId: string;
  releaseDate: string;
  totalTracks: number;
  genres: string[];
}

export interface Artist {
  id: string;
  name: string;
  image: string;
  followers: number;
  popularity: number;
  genres: string[];
}

export interface User {
  id: number;
  name: string;
  lastName?: string;
  email: string;
}
