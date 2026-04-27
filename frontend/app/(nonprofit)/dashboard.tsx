import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Image, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';
import { Logo } from '../../src/components/Logo';

export default function Dashboard() {
  const { api, user } = useAuth();
  const router = useRouter();
  const [opps, setOpps] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [o, p] = await Promise.all([
        api.get('/opportunities/mine/list'),
        api.get('/hours/pending'),
      ]);
      setOpps(o.data);
      setPending(p.data);
    } catch {}
  }, [api]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const deleteOpp = (id: string) => {
    Alert.alert('Delete opportunity?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/opportunities/${id}`);
            load();
          } catch (e: any) {
            Alert.alert('Error', formatApiError(e));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={opps}
        keyExtractor={(o) => o.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.headerTop}>
              <Logo size={36} />
              <Text style={styles.brand}>MI Volunteer</Text>
            </View>
            <Text style={styles.label}>NONPROFIT</Text>
            <Text style={styles.title}>{user?.org_name || user?.name}</Text>
            <Text style={styles.sub} numberOfLines={2}>{user?.org_description}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statNum}>{opps.length}</Text>
                <Text style={styles.statLbl}>OPPS POSTED</Text>
              </View>
              <View style={[styles.statCard, { backgroundColor: colors.cherryRed }]}>
                <Text style={[styles.statNum, { color: colors.bg }]}>{pending.length}</Text>
                <Text style={[styles.statLbl, { color: colors.sandstone }]}>PENDING HOURS</Text>
              </View>
            </View>

            <TouchableOpacity
              testID="post-new-btn"
              style={styles.postBtn}
              onPress={() => router.push('/(nonprofit)/new-opportunity')}
            >
              <Feather name="plus" size={18} color={colors.bg} />
              <Text style={styles.postBtnText}>Post new opportunity</Text>
            </TouchableOpacity>

            <Text style={[styles.label, { marginTop: spacing.lg }]}>YOUR OPPORTUNITIES</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.oppRow}>
            {item.image_url ? (
              <Image source={{ uri: item.image_url }} style={styles.oppThumb} />
            ) : (
              <View style={[styles.oppThumb, { backgroundColor: colors.bgTertiary }]} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.oppTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.oppMeta}>{item.date} · {item.city}</Text>
              <Text style={styles.oppMeta}>Needs {item.volunteers_needed}</Text>
            </View>
            <TouchableOpacity
              testID={`delete-${item.id}`}
              onPress={() => deleteOpp(item.id)}
              style={styles.deleteBtn}
            >
              <Feather name="trash-2" size={16} color={colors.error} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="inbox" size={28} color={colors.textTertiary} />
            <Text style={styles.emptyText}>No opportunities yet. Post your first one above.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  brand: { ...font.bodyBold, color: colors.superiorBlue, fontSize: 15 },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.xs },
  sub: { ...font.body, color: colors.textSecondary, marginBottom: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  statCard: {
    flex: 1, backgroundColor: colors.superiorBlue,
    padding: spacing.md, borderRadius: radius.md, ...shadow.ambient,
  },
  statNum: { ...font.h1, fontSize: 36, lineHeight: 38, color: colors.bg },
  statLbl: { ...font.label, color: colors.sandstone, fontSize: 10, marginTop: 2 },
  postBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cherryRed,
    paddingVertical: spacing.md, borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  postBtnText: { ...font.bodyBold, color: colors.bg },
  oppRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.sm, ...shadow.ambient,
  },
  oppThumb: { width: 56, height: 56, borderRadius: radius.sm },
  oppTitle: { ...font.bodyBold, color: colors.textPrimary },
  oppMeta: { ...font.caption, color: colors.textSecondary },
  deleteBtn: {
    width: 36, height: 36, borderRadius: radius.pill,
    backgroundColor: colors.cherryRedLight,
    alignItems: 'center', justifyContent: 'center',
  },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary, textAlign: 'center' },
});
