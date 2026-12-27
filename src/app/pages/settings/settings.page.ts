import { AfterViewInit, ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BACKGROUND_KEY, genreImageKey } from '../../core/appearance.service';
import { AuthService } from '../../core/auth.service';
import { GenreStyleService } from '../../core/genre-style.service';
import { ImagesService } from '../../core/images.service';
import { PlayerService } from '../../core/player.service';
import {
  ACCENTS, BackgroundType, COVER_SIZES, CoverSize, FONTS, GENRE_FAMILIES, GRADIENTS, GenreStyle, HOME_SECTIONS, HomeSectionId, ThemeMode,
} from '../../core/personalization';
import { AVATAR_KEY, ProfileService } from '../../core/profile.service';
import { SettingsService } from '../../core/settings.service';
import { ToastService } from '../../core/toast.service';
import { CoverComponent } from '../../shared/cover.component';
import { ImagePickerComponent } from '../../shared/image-picker.component';
import { SpotifyLogoComponent } from '../../shared/spotify-logo.component';
import { SpotifyAuthService } from '../../spotify/spotify-auth.service';
import { SpotifyLibraryService } from '../../spotify/spotify-library.service';

const value = (event: Event) => (event.target as HTMLInputElement).value;
const checked = (event: Event) => (event.target as HTMLInputElement).checked;

/** Configuración: perfil, apariencia, fondo, texto, Inicio, estilo por género y cuentas */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [ImagePickerComponent, CoverComponent, SpotifyLogoComponent, RouterLink],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
})
export class SettingsPage implements AfterViewInit {
  readonly service = inject(SettingsService);
  readonly images = inject(ImagesService);
  readonly profile = inject(ProfileService);
  readonly genre = inject(GenreStyleService);
  readonly player = inject(PlayerService);
  readonly auth = inject(AuthService);
  readonly spotifyAuth = inject(SpotifyAuthService);
  readonly library = inject(SpotifyLibraryService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  /** Sección visible, para resaltar su botón en el menú */
  readonly current = signal('perfil');

  readonly s = this.service.settings;
  readonly accents = ACCENTS;
  readonly fonts = FONTS;
  readonly coverSizes = COVER_SIZES;
  readonly gradients = GRADIENTS;
  readonly families = GENRE_FAMILIES;
  readonly sectionLabels = Object.fromEntries(HOME_SECTIONS.map((h) => [h.id, h.label])) as Record<HomeSectionId, string>;
  readonly backgroundKey = BACKGROUND_KEY;
  readonly avatarKey = AVATAR_KEY;
  readonly genreImageKey = genreImageKey;
  readonly value = value;
  readonly checked = checked;

  readonly nav = [
    { id: 'perfil', label: 'Perfil' },
    { id: 'apariencia', label: 'Apariencia' },
    { id: 'fondo', label: 'Fondo' },
    { id: 'texto', label: 'Texto' },
    { id: 'inicio', label: 'Inicio' },
    { id: 'generos', label: 'Géneros' },
    { id: 'cuentas', label: 'Cuentas' },
  ];

  readonly isCustomAccent = computed(() => !ACCENTS.some((a) => a.color === this.s().appearance.accent));

  readonly backgroundPreview = computed(() => {
    const b = this.s().background;
    if (b.type === 'image') {
      const img = this.images.get(BACKGROUND_KEY);
      return img ? `url("${img}") center / cover` : 'var(--surface-2)';
    }
    if (b.type === 'gradient') return `linear-gradient(${b.angle}deg, ${b.colors[0]}, ${b.colors[1]})`;
    return 'var(--content-bg)';
  });

  ngAfterViewInit(): void {
    // Enlaces como "Elegir secciones" en Inicio llegan con #inicio
    const fragment = this.route.snapshot.fragment;
    if (fragment) setTimeout(() => this.scrollTo(fragment, 'auto'));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) this.current.set(visible.target.id);
      },
      { rootMargin: '-20% 0px -60% 0px' },
    );
    this.nav.forEach((n) => {
      const el = this.section(n.id);
      if (el) observer.observe(el);
    });
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  /** El contenido se desplaza dentro de su propio contenedor, por eso no sirven los enlaces #ancla */
  scrollTo(id: string, behavior: ScrollBehavior = 'smooth'): void {
    const el = this.section(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : behavior, block: 'start' });
    this.current.set(id);
  }

  private section(id: string): HTMLElement | null {
    return (this.host.nativeElement as HTMLElement).querySelector(`#${CSS.escape(id)}`);
  }

  // --- Subidas de imágenes ---
  readonly uploadAvatar = (file: File) => this.images.upload(AVATAR_KEY, file, 'avatar');
  readonly uploadBackground = async (file: File) => {
    await this.images.upload(BACKGROUND_KEY, file, 'background');
    this.service.update('background', { type: 'image' });
  };
  readonly genreUploader = (id: string) => (file: File) => this.images.upload(genreImageKey(id), file, 'background');

  // --- Acciones ---
  setMode(mode: ThemeMode): void {
    this.service.update('appearance', { mode });
  }

  setAccent(color: string): void {
    this.service.update('appearance', { accent: color });
  }

  setFont(font: string): void {
    this.service.update('appearance', { font });
  }

  setCoverSize(coverSize: CoverSize): void {
    this.service.update('appearance', { coverSize });
  }

  setBackgroundType(type: BackgroundType): void {
    this.service.update('background', { type });
  }

  setGradient(colors: readonly [string, string]): void {
    this.service.update('background', { type: 'gradient', colors: [colors[0], colors[1]] });
  }

  setGradientColor(index: 0 | 1, color: string): void {
    const colors = [...this.s().background.colors] as [string, string];
    colors[index] = color;
    this.service.update('background', { colors });
  }

  toggleSection(id: HomeSectionId, visible: boolean): void {
    this.service.update('home', { sections: this.s().home.sections.map((s) => (s.id === id ? { ...s, visible } : s)) });
  }

  moveSection(index: number, to: number): void {
    const sections = [...this.s().home.sections];
    if (to < 0 || to >= sections.length) return;
    sections.splice(to, 0, ...sections.splice(index, 1));
    this.service.update('home', { sections });
  }

  updateGenre(id: string, changes: Partial<GenreStyle>): void {
    const styles = this.s().genres.styles;
    this.service.update('genres', { styles: { ...styles, [id]: { ...styles[id], ...changes } } });
  }

  setGenreColor(id: string, index: 0 | 1, color: string): void {
    const colors = [...this.s().genres.styles[id].colors] as [string, string];
    colors[index] = color;
    this.updateGenre(id, { colors });
  }

  async resetGenre(id: string): Promise<void> {
    const family = GENRE_FAMILIES.find((f) => f.id === id)!;
    this.updateGenre(id, { enabled: true, accent: family.accent, colors: [...family.colors] });
    await this.images.remove(genreImageKey(id));
  }

  showError(message: string): void {
    this.toast.show(message, 'error');
  }

  async resetAll(): Promise<void> {
    if (!confirm('¿Restablecer toda la personalización? Se borran tu foto, fondos y estilos (tus listas se conservan).')) return;
    this.service.reset();
    await Promise.all([AVATAR_KEY, BACKGROUND_KEY, ...GENRE_FAMILIES.map((f) => genreImageKey(f.id))].map((k) => this.images.remove(k)));
    this.toast.show('Personalización restablecida');
  }
}
