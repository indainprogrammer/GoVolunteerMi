export const colors = {
  bg: '#F4F3ED',
  bgSecondary: '#FFFFFF',
  bgTertiary: '#EAE8DF',
  textPrimary: '#0A131A',
  textSecondary: '#4A5965',
  textTertiary: '#8392A0',
  superiorBlue: '#0F2537',
  michiganPine: '#1E3F33',
  sandstone: '#D9CBB6',
  cherryRed: '#D9383A',
  cherryRedLight: '#FDECEB',
  success: '#2D6A4F',
  warning: '#D48B29',
  error: '#D9383A',
  border: '#E5E3DA',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };

export const radius = { sm: 8, md: 16, lg: 24, pill: 9999 };

export const shadow = {
  ambient: {
    shadowColor: '#0F2537',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 4,
  },
  heavy: {
    shadowColor: '#0F2537',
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
