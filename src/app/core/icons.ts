import { addIcons } from 'ionicons';
import { defineCustomElement } from 'ionicons/components/ion-icon.js';
import {
  alertCircle, arrowForward, checkmark, chevronBack, close, colorPalette, heart, heartOutline, home, homeOutline,
  library, libraryOutline, logInOutline, logOutOutline, moon, musicalNote, musicalNotes, pause, personCircleOutline,
  play, playSkipBack, playSkipForward, search, searchOutline, sparkles, sunny, timeOutline, volumeHigh, volumeMute,
} from 'ionicons/icons';

// Solo los iconos que usa la app (registrar todos agregaba cientos de KB)
export function registerIcons(): void {
  defineCustomElement();
  addIcons({
    alertCircle, arrowForward, checkmark, chevronBack, close, colorPalette, heart, heartOutline, home, homeOutline,
    library, libraryOutline, logInOutline, logOutOutline, moon, musicalNote, musicalNotes, pause, personCircleOutline,
    play, playSkipBack, playSkipForward, search, searchOutline, sparkles, sunny, timeOutline, volumeHigh, volumeMute,
  });
}
