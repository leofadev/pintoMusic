import { addIcons } from 'ionicons';
import { defineCustomElement } from 'ionicons/components/ion-icon.js';
import {
  add, alertCircle, arrowDown, arrowForward, arrowUp, camera, checkmark, chevronBack, close, colorPalette, colorWandOutline,
  createOutline, eyeOffOutline, eyeOutline, gridOutline, heart, heartOutline, home, imageOutline, library, listOutline,
  logInOutline, logOutOutline, moon, musicalNote, musicalNotes, pause, personCircleOutline, personOutline, play,
  playSkipBack, playSkipForward, refresh, search, settings, settingsOutline, sparkles, sunny, textOutline, timeOutline,
  trashOutline, volumeHigh, volumeMute,
} from 'ionicons/icons';

// Solo los iconos que usa la app (registrar todos agregaba cientos de KB)
export function registerIcons(): void {
  defineCustomElement();
  addIcons({
    add, alertCircle, arrowDown, arrowForward, arrowUp, camera, checkmark, chevronBack, close, colorPalette, colorWandOutline,
    createOutline, eyeOffOutline, eyeOutline, gridOutline, heart, heartOutline, home, imageOutline, library, listOutline,
    logInOutline, logOutOutline, moon, musicalNote, musicalNotes, pause, personCircleOutline, personOutline, play,
    playSkipBack, playSkipForward, refresh, search, settings, settingsOutline, sparkles, sunny, textOutline, timeOutline,
    trashOutline, volumeHigh, volumeMute,
  });
}
