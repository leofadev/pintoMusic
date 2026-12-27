import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SettingsPanelComponent } from '../../shared/settings-panel.component';

/** En móvil los ajustes tienen su propia pestaña (en escritorio están en la barra lateral) */
@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsPanelComponent],
  template: `<div class="page"><header class="hero compact"><h1>Ajustes</h1></header><app-settings-panel /></div>`,
})
export class SettingsPage {}
