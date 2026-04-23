import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

export default function NonprofitProfile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const onLogout = async () => {
    await logout();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView>
        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1758599668280-317754ffe1aa?crop=entropy&cs=srgb&fm=jpg&q=85&w=940' }}
          style={styles.header}
          imageStyle={styles.headerImg}
        >
          <View style={styles.overlay} />
          <View style={styles.avatarBig}>
            <Feather name="briefcase" size={36} color={colors.cherryRed} />
          </View>
          <Text style={styles.name}>{user?.org_name || user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.pill}>
            <Text style={styles.pillText}>NONPROFIT</Text>
          </View>
        </ImageBackground>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>ABOUT</Text>
          <Text style={styles.cardText}>
            {user?.org_description || 'Tell volunteers about your mission in your organization settings.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>LOCATION</Text>
          <Text style={styles.cardText}>{user?.city}, {user?.county} County, Michigan</Text>
        </View>

        <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={onLogout}>
          <Feather name="log-out" size={18} color={colors.cherryRed} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { height: 260, alignItems: 'center', justifyContent: 'center' },
  headerImg: { resizeMode: 'cover' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15, 37, 55, 0.65)' },
  avatarBig: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.cherryRedLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  name: { ...font.h2, color: colors.bg, marginBottom: 2, paddingHorizontal: spacing.md, textAlign: 'center' },
  email: { ...font.body, color: colors.sandstone, marginBottom: spacing.sm },
  pill: {
    backgroundColor: colors.cherryRed,
    paddingHorizontal: spacing.md, paddingVertical: 4,
    borderRadius: radius.pill,
  },
  pillText: { ...font.label, color: colors.bg },
  card: {
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    margin: spacing.lg, marginBottom: 0, ...shadow.ambient,
  },
  cardLabel: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  cardText: { ...font.body, color: colors.textPrimary },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 2, borderColor: colors.cherryRed,
    paddingVertical: spacing.md, margin: spacing.lg, marginTop: spacing.xl,
    borderRadius: radius.pill,
  },
  logoutText: { ...font.bodyBold, color: colors.cherryRed },
});
