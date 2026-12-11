import { Platform } from 'react-native';

/** Fonte condensada dos títulos, equivalente à Bahnschrift usada na web. */
export const fonteTitulo = Platform.select({
  web: "Bahnschrift, 'DIN Alternate', 'Segoe UI', system-ui, sans-serif",
  ios: 'DIN Alternate',
  default: 'sans-serif-condensed',
});
