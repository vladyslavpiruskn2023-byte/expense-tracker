import { useSettingsStore } from '../store/useSettingsStore';
import { colors as dark } from './colors';

const light: typeof dark = {
  background: '#F4F7F6',
  surface: '#FFFFFF',
  surfaceVariant: '#E3ECE9',
  outline: '#C2CFCB',
  primary: '#007A55',
  onPrimary: '#FFFFFF',
  text: '#121A1D',
  textMuted: '#55666C',
  error: '#BA1A1A',
  warning: '#9A6A00',
  success: '#007A55',
};

export type Palette = typeof dark;

export function useTheme(): Palette {
  const theme = useSettingsStore((s) => s.theme);
  return theme === 'light' ? light : dark;
}
