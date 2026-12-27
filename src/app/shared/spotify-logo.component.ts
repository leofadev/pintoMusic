import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-spotify-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="0 0 168 168" aria-hidden="true"><path fill="currentColor" d="M84 0a84 84 0 1 0 0 168A84 84 0 0 0 84 0Zm38.5 121.2a5.2 5.2 0 0 1-7.2 1.7c-19.7-12-44.5-14.8-73.7-8.1a5.2 5.2 0 1 1-2.3-10.2c32-7.3 59.5-4.2 81.5 9.3a5.2 5.2 0 0 1 1.7 7.3Zm10.3-22.9a6.5 6.5 0 0 1-9 2.1c-22.5-13.8-56.8-17.8-83.4-9.7a6.5 6.5 0 1 1-3.8-12.5c30.4-9.2 68.2-4.8 94 11.1a6.5 6.5 0 0 1 2.2 9Zm.9-23.8C106.7 58.5 62 57 36.1 64.9a7.8 7.8 0 1 1-4.5-15c29.8-9 79.2-7.3 110.3 11.2a7.8 7.8 0 0 1-8.2 13.4Z"/></svg>`,
  styles: `:host { display: inline-flex; color: #1ed760; } svg { width: 100%; height: 100%; }`,
})
export class SpotifyLogoComponent {}
