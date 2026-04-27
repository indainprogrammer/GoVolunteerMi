import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ImageBackground, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, font, spacing, radius, shadow } from '../src/theme';
import { Logo } from '../src/components/Logo';

export default function Welcome() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ImageBackground
          source={{ uri: 'https://images.pexels.com/photos/36284667/pexels-photo-36284667.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940' }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <View style={styles.brandRow}>
              <Logo size={44} showWordmark variant="inverted" />
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>MICHIGAN ONLY</Text>
            </View>
            <Text style={styles.heroTitle}>Give your{'\n'}hours to{'\n'}Michigan.</Text>
            <Text style={styles.heroSubtitle}>
              Find real volunteer opportunities. Track every hour. See where you stand.
            </Text>
          </View>
        </ImageBackground>

        <View style={styles.body}>
          <Text style={styles.sectionLabel}>GET STARTED</Text>

          <TouchableOpacity
            testID="volunteer-signup-card"
            style={[styles.choiceCard, { backgroundColor: colors.superiorBlue }]}
            onPress={() => router.push('/(auth)/register?role=volunteer')}
            activeOpacity={0.85}
          >
            <View style={styles.choiceIconWrap}>
              <Feather name="user" size={24} color={colors.bg} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.choiceTitle, { color: colors.bg }]}>I want to volunteer</Text>
              <Text style={[styles.choiceSub, { color: colors.sandstone }]}>
                Find shifts, track hours, climb the leaderboard.
              </Text>
            </View>
            <Feather name="arrow-right" size={20} color={colors.bg} />
          </TouchableOpacity>

          <TouchableOpacity
            testID="nonprofit-signup-card"
            style={[styles.choiceCard, { backgroundColor: colors.bgSecondary, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.push('/(auth)/register?role=nonprofit')}
            activeOpacity={0.85}
          >
            <View style={[styles.choiceIconWrap, { backgroundColor: colors.cherryRedLight }]}>
              <Feather name="briefcase" size={24} color={colors.cherryRed} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.choiceTitle, { color: colors.textPrimary }]}>I run a nonprofit</Text>
              <Text style={[styles.choiceSub, { color: colors.textSecondary }]}>
                Post opportunities. Approve hours. Build your crew.
              </Text>
            </View>
            <Feather name="arrow-right" size={20} color={colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.signinRow}>
            <Text style={styles.signinText}>Already have an account?</Text>
            <TouchableOpacity testID="login-link" onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.signinLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: spacing.xl },
  hero: { height: 440, marginBottom: spacing.xl },
  heroImage: { resizeMode: 'cover' },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 37, 55, 0.55)',
  },
  heroContent: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cherryRed,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  badgeText: { ...font.label, color: colors.bgSecondary, letterSpacing: 1.2 },
  heroTitle: {
    ...font.hero,
    color: colors.bgSecondary,
    marginBottom: spacing.md,
  },
  heroSubtitle: {
    ...font.bodyLarge,
    color: colors.sandstone,
    maxWidth: '90%',
  },
  body: { paddingHorizontal: spacing.lg },
  sectionLabel: {
    ...font.label,
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    gap: spacing.md,
    ...shadow.ambient,
  },
  choiceIconWrap: {
    width: 48, height: 48,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  choiceTitle: { ...font.h3, marginBottom: 2 },
  choiceSub: { ...font.caption },
  signinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.lg,
  },
  signinText: { ...font.body, color: colors.textSecondary },
  signinLink: { ...font.bodyBold, color: colors.superiorBlue },
});
