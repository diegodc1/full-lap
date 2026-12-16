import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';

const FullLapPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef3ff', 100: '#dbe5ff', 200: '#b9ccff', 300: '#8eacff', 400: '#5b8cff',
      500: '#3d6ff0', 600: '#2459d6', 700: '#1d47ab', 800: '#183a8a', 900: '#132d6b', 950: '#0b1b3f'
    }
  }
});

export const PRIMENG_THEME = {
  preset: FullLapPreset,
  options: { darkModeSelector: '.fl-dark' }
};
