import { genreFamilyOf, majorityFamily } from './personalization';
import { mergeSettings } from './settings.service';

describe('estilo por género', () => {
  it('reconoce la familia según los géneros', () => {
    expect(genreFamilyOf(['trap latino', 'urbano latino'])?.id).toBe('latino');
    expect(genreFamilyOf(['pop', 'reggueton', 'trap'])?.id).toBe('latino');
    expect(genreFamilyOf(['vallenato', 'pop', 'tropical'])?.id).toBe('tropical');
    expect(genreFamilyOf(['argentine hip hop'])?.id).toBe('urbano');
    expect(genreFamilyOf(['pop'])?.id).toBe('pop');
    expect(genreFamilyOf([])).toBeUndefined();
  });
});

describe('configuración', () => {
  it('completa con valores por defecto lo que falte en lo guardado', () => {
    const s = mergeSettings({ appearance: { mode: 'light' } as never, home: { greeting: 'Hola', sections: [{ id: 'tracks', visible: false }] } });
    expect(s.appearance.mode).toBe('light');
    expect(s.appearance.font).toBe('inter');
    expect(s.home.sections[0]).toEqual({ id: 'tracks', visible: false });
    expect(s.home.sections.length).toBe(5);
    expect(s.genres.styles['pop'].enabled).toBeTrue();
  });
});

describe('género de una lista', () => {
  it('elige la familia que más se repite entre sus canciones', () => {
    expect(majorityFamily([['rock'], ['punk rock'], ['pop'], []])?.id).toBe('rock');
    expect(majorityFamily([[], []])).toBeUndefined();
  });
});
