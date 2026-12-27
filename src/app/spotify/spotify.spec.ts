import { drmHelp } from './spotify-sdk.service';
import { base64Url, codeChallenge, randomString } from './pkce';
import { pickImage, toTrack } from './spotify-api.service';

describe('PKCE', () => {
  it('genera verificadores con el alfabeto permitido', () => {
    const value = randomString(64);
    expect(value.length).toBe(64);
    expect(/^[A-Za-z0-9\-._~]+$/.test(value)).toBeTrue();
  });

  it('codifica en base64url sin relleno', () => {
    expect(base64Url(new Uint8Array([251, 255]).buffer)).toBe('-_8');
  });

  it('calcula el challenge S256 del ejemplo del RFC 7636', async () => {
    expect(await codeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});

describe('Spotify API', () => {
  it('elige la imagen más pequeña que cumpla el tamaño mínimo', () => {
    const images = [
      { url: 'grande', width: 640 },
      { url: 'chica', width: 64 },
      { url: 'media', width: 300 },
    ];
    expect(pickImage(images, 160)).toBe('media');
    expect(pickImage(images, 1000)).toBe('grande');
    expect(pickImage(null)).toBeUndefined();
  });

  it('convierte una canción de Spotify al modelo de la app', () => {
    const track = toTrack({
      id: 'x', name: 'Canción', uri: 'spotify:track:x', type: 'track', duration_ms: 1000,
      artists: [{ name: 'A' }, { name: 'B' }], album: { id: 'al', name: 'Disco', images: [{ url: 'img', width: 64 }] },
    });
    expect(track).toEqual(jasmine.objectContaining({ artist: 'A, B', uri: 'spotify:track:x', previewUrl: null, source: 'spotify', image: 'img' }));
  });
});

describe('ayuda de Widevine', () => {
  it('da instrucciones específicas para Brave', () => {
    expect(drmHelp({ brave: {} } as never)).toContain('brave://settings/extensions');
    expect(drmHelp({} as never)).toContain('Chrome');
  });
});
