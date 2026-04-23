import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

export default function Profile() {
  const { user, api, logout, refreshMe } = useAuth();
  const router = useRouter();
  const [signups, setSignups] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/my/signups');
      setSignups(data);
      await refreshMe();
    } catch {}
  }, [api, refreshMe]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onLogout = async () => {
    await logout();
    router.replace('/');
  };

  const hours = user?.total_hours || 0;
  const tier = hours >= 100 ? 'Great Lakes Legend' : hours >= 50 ? 'Pure Michigan' : hours >= 20 ? 'Mitten Maker' : 'Getting Started';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ImageBackground
          source={{ uri: 'https://images.pexels.com/photos/19219015/pexels-photo-19219015.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940' }}
          style={styles.header}
          imageStyle={styles.headerImg}
        >
          <View style={styles.overlay} />
          <View style={styles.avatarBig}>
            <Text style={styles.avatarBigText}>{user?.name?.[0] || '?'}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.tierPill}>
            <Feather name="star" size={12} color={colors.cherryRed} />
            <Text style={styles.tierText}>{tier}</Text>
          </View>
        </ImageBackground>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{hours.toFixed(1)}</Text>
            <Text style={styles.statLbl}>HOURS</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{signups.length}</Text>
            <Text style={styles.statLbl}>SHIFTS</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNum}>{user?.city || 'MI'}</Text>
            <Text style={styles.statLbl}>HOMETOWN</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>UPCOMING SHIFTS</Text>
        {signups.length === 0 ? (
          <Text style={styles.emptyText}>Nothing on the calendar yet.</Text>
        ) : (
          signups.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={styles.signupRow}
              onPress={() => router.push(`/opportunity/${s.id}`)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.signupTitle} numberOfLines={1}>{s.title}</Text>
                <Text style={styles.signupMeta}>{s.nonprofit_name} · {s.date}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ))
        )}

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
  scroll: { paddingBottom: spacing.xxl },
  header: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.md,
  },
  headerImg: { resizeMode: 'cover' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 37, 55, 0.55)',
  },
  avatarBig: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: colors.sandstone,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarBigText: { ...font.hero, fontSize: 40, lineHeight: 44, color: colors.superiorBlue },
  name: { ...font.h2, color: colors.bg, marginBottom: 2 },
  email: { ...font.body, color: colors.sandstone, marginBottom: spacing.sm },
  tierPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.md, paddingVertical: 4,
    borderRadius: radius.pill,
  },
  tierText: { ...font.label, color: colors.cherryRed },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    margin: spacing.lg, padding: spacing.md,
    borderRadius: radius.md,
    ...shadow.ambient,
  },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { ...font.h2, color: colors.superiorBlue },
  statLbl: { ...font.label, color: colors.textSecondary, fontSize: 10, marginTop: 2 },
  sectionLabel: { ...font.label, color: colors.textTertiary, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary, paddingHorizontal: spacing.lg },
  signupRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bgSecondary,
    padding: spacing.md,
    marginHorizontal: spacing.lg, marginBottom: spacing.sm,
    borderRadius: radius.md, ...shadow.ambient,
  },
  signupTitle: { ...font.bodyBold, color: colors.textPrimary },
  signupMeta: { ...font.caption, color: colors.textSecondary, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 2, borderColor: colors.cherryRed,
    paddingVertical: spacing.md, marginHorizontal: spacing.lg,
    borderRadius: radius.pill, marginTop: spacing.lg,
  },
  logoutText: { ...font.bodyBold, color: colors.cherryRed },
});
