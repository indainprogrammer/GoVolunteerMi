export const colors = {
  // Backgrounds
  bg: '#F5FAFE',           // soft pale blue tint (matches logo backdrop, lighter)
  bgSecondary: '#FFFFFF',
  bgTertiary: '#DDEAF6',   // logo's light-blue backdrop

  // Text
  textPrimary: '#0F1419',  // logo ink
  textSecondary: '#4A5965',
  textTertiary: '#8392A0',

  // Brand (kept legacy key names so other files don't need refactor)
  superiorBlue: '#1B4A6F',   // deep navy
  michiganPine: '#2D7DB8',   // sky blue (used for primary buttons & accept actions)
  sandstone: '#DDEAF6',      // light-blue muted on dark hero overlays
  cherryRed: '#E8A220',      // golden amber (logo yellow, deeper for CTA contrast)
  cherryRedLight: '#FBEBC9', // soft gold tint

  // Status
  success: '#2D6A4F',
  warning: '#D48B29',
  error: '#D9383A',
  border: '#D6E4F0',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };

export const radius = { sm: 8, md: 16, lg: 24, pill: 9999 };

export const shadow = {
  ambient: {
    shadowColor: '#1B4A6F',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 4,
  },
  heavy: {
    shadowColor: '#1B4A6F',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.1,
    shadowRadius: 32,
    elevation: 8,
  },
};

export const font = {
  h1: { fontSize: 40, lineHeight: 44, letterSpacing: -1, fontFamily: 'Outfit_700Bold' },
  h2: { fontSize: 28, lineHeight: 34, letterSpacing: -0.5, fontFamily: 'Outfit_700Bold' },
  h3: { fontSize: 20, lineHeight: 26, letterSpacing: -0.2, fontFamily: 'Outfit_700Bold' },
  hero: { fontSize: 56, lineHeight: 58, letterSpacing: -1.5, fontFamily: 'Outfit_900Black' },
  bodyLarge: { fontSize: 18, lineHeight: 26, fontFamily: 'PlusJakartaSans_500Medium' },
  body: { fontSize: 16, lineHeight: 24, fontFamily: 'PlusJakartaSans_400Regular' },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontFamily: 'PlusJakartaSans_500Medium' },
  bodyBold: { fontSize: 16, lineHeight: 24, fontFamily: 'PlusJakartaSans_600SemiBold' },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: 'PlusJakartaSans_400Regular' },
};

export const LOGO_URL =
  'https://customer-assets.emergentagent.com/job_impact-tracker-mi/artifacts/lr6pm33n_Screenshot%202026-04-15%202.26.07%20PM.png';
