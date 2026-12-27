import { normalizeCatalog, parseGenres, playablePreview } from './catalog.service';

describe('catálogo', () => {
  it('convierte el texto de géneros en una lista', () => {
    expect(parseGenres("['pop', ' electronica']")).toEqual(['pop', 'electronica']);
    expect(parseGenres(['pop', ' reggueton'])).toEqual(['pop', 'reggueton']);
    expect(parseGenres('')).toEqual([]);
    expect(parseGenres('no es una lista')).toEqual([]);
  });

  it('solo acepta audios de muestra reproducibles', () => {
    expect(playablePreview('https://p.scdn.co/mp3-preview/abc')).toBe('https://p.scdn.co/mp3-preview/abc');
    expect(playablePreview('https://music.youtube.com/watch?v=x')).toBeNull();
    expect(playablePreview(null)).toBeNull();
    expect(playablePreview('texto')).toBeNull();
  });

  it('une canciones con su álbum y artista, aunque los ids lleguen como números', () => {
    const { tracks, albums, artists } = normalizeCatalog(
      [{ id: 7, name: 'Houdini', album_id: 1, artist_id: '2', duration_ms: '185000', preview_url: 'https://p.scdn.co/x' }],
      [{ id: 1, name: 'Radical Optimism', image: 'a.jpg', artist_id: 2, release_date: '2024-05-03', total_tracks: '11', genres: "['pop']" }],
      [{ id: 2, name: 'Dua Lipa', image: 'b.jpg', followers: '100', popularity: '90', genres: "['pop']" }],
    );
    expect(tracks[0]).toEqual(
      jasmine.objectContaining({ id: '7', artist: 'Dua Lipa', album: 'Radical Optimism', albumId: '1', image: 'a.jpg', durationMs: 185000, source: 'catalog' }),
    );
    expect(albums[0].artistId).toBe('2');
    expect(artists[0].followers).toBe(100);
  });
});
