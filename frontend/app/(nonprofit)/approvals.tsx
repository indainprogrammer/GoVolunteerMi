import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

export default function Approvals() {
  const { api } = useAuth();
  const [pending, setPending] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/hours/pending');
      setPending(data);
    } catch {}
  }, [api]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const act = async (id: string, action: 'approve' | 'reject') => {
    try {
      await api.post(`/hours/${id}/${action}`);
      load();
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={pending}
        keyExtractor={(l) => l.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <Text style={styles.label}>APPROVE HOURS</Text>
            <Text style={styles.title}>Hour requests</Text>
            <Text style={styles.sub}>Volunteers submitted these hours — approve or reject to update their record.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.user_name}</Text>
                <Text style={styles.oppTitle} numberOfLines={1}>{item.opportunity_title}</Text>
                {item.note ? (
                  <Text style={styles.note} numberOfLines={2}>&ldquo;{item.note}&rdquo;</Text>
                ) : null}
              </View>
              <View style={styles.hoursBadge}>
                <Text style={styles.hoursBadgeText}>{item.hours}</Text>
                <Text style={styles.hoursBadgeLbl}>HRS</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                testID={`reject-${item.id}`}
                style={[styles.actBtn, styles.reject]}
                onPress={() => act(item.id, 'reject')}
              >
                <Feather name="x" size={18} color={colors.error} />
                <Text style={styles.actText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                testID={`approve-${item.id}`}
                style={[styles.actBtn, styles.approve]}
                onPress={() => act(item.id, 'approve')}
              >
                <Feather name="check" size={18} color={colors.bg} />
                <Text style={[styles.actText, { color: colors.bg }]}>Approve</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="check-circle" size={32} color={colors.success} />
            <Text style={styles.emptyText}>You&rsquo;re all caught up. No pending hours.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.xs },
  sub: { ...font.body, color: colors.textSecondary, marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.md, ...shadow.ambient,
  },
  rowTop: { flexDirection: 'row', gap: spacing.md },
  name: { ...font.bodyBold, color: colors.textPrimary },
  oppTitle: { ...font.body, color: colors.textSecondary, marginTop: 2 },
  note: { ...font.caption, fontStyle: 'italic', color: colors.textTertiary, marginTop: spacing.xs },
  hoursBadge: {
    backgroundColor: colors.superiorBlue,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.md, alignItems: 'center',
  },
  hoursBadgeText: { ...font.h2, color: colors.bg },
  hoursBadgeLbl: { ...font.label, fontSize: 10, color: colors.sandstone },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  actBtn: {
    flex: 1, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 6,
    paddingVertical: spacing.sm + 2, borderRadius: radius.pill,
  },
  reject: { backgroundColor: colors.cherryRedLight },
  approve: { backgroundColor: colors.success },
  actText: { ...font.bodyBold, fontSize: 14, color: colors.error },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary, textAlign: 'center' },
});
