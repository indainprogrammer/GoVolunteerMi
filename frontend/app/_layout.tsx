import React from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useFonts, Outfit_700Bold, Outfit_900Black } from '@expo-google-fonts/outfit';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { View, ActivityIndicator, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth';
import { colors } from '../src/theme';

function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  React.useEffect(() => {
    if (loading) return;
    
    const first = segments[0] as string | undefined;
    const inAuth = first === '(auth)';
    const inVolunteer = first === '(volunteer)';
    const inNonprofit = first === '(nonprofit)';
    const isVerify = inAuth && (segments[1] as string) === 'verify';

    if (!user) {
      // Allow index (welcome) and (auth) screens
      if (inVolunteer || inNonprofit) {
        router.replace('/');
      }
    } else {
      // Allow verify screen even when logged in
      if (isVerify) return;
      // User is authenticated - route to appropriate section
      if (inAuth || !first || first === 'index') {
        // At root or in auth, redirect to appropriate dashboard
        if (user.role === 'volunteer') {
          router.replace('/(volunteer)/home');
        } else if (user.role === 'nonprofit') {
          router.replace('/(nonprofit)/dashboard');
        }
      } else if (user.role === 'volunteer' && inNonprofit) {
        // Volunteer trying to access nonprofit area
        router.replace('/(volunteer)/home');
      } else if (user.role === 'nonprofit' && inVolunteer) {
        // Nonprofit trying to access volunteer area
        router.replace('/(nonprofit)/dashboard');
      }
    }
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.superiorBlue} />
      </View>
    );
  }
  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Outfit_700Bold,
    Outfit_900Black,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.superiorBlue} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.bg} />
      <AuthProvider>
        <RouteGuard>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(volunteer)" />
            <Stack.Screen name="(nonprofit)" />
            <Stack.Screen name="opportunity/[id]" options={{ presentation: 'card' }} />
            <Stack.Screen name="chat/[id]" options={{ presentation: 'card' }} />
          </Stack>
        </RouteGuard>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
});
