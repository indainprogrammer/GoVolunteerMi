import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

type Scope = 'friends' | 'city' | 'county' | 'state';

export default function Leaderboard() {
  const { api, user } = useAuth();
  const [scope, setScope] = useState<Scope>('state');
  const [data, setData] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: d } = await api.get(`/leaderboard/${scope}`);
      setData(d);
    } catch {
      setData([]);
    }
  }, [api, scope]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const scopeLabel: Record<Scope, string> = {
    friends: 'Friends',
    city: user?.city || 'City',
    county: (user?.county || 'County') + ' Co.',
    state: 'Michigan',
  };

  const top = data[0];
  const restData = data.slice(1);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.label}>RANKINGS</Text>
        <Text style={styles.title}>Leaderboard</Text>
      </View>

      <View style={styles.scopeTabs}>
        {(['friends', 'city', 'county', 'state'] as Scope[]).map((s) => {
          const active = s === scope;
          return (
            <TouchableOpacity
              key={s}
              testID={`scope-${s}`}
              style={[styles.scopeTab, active && styles.scopeTabActive]}
              onPress={() => setScope(s)}
            >
              <Text style={[styles.scopeTabText, active && styles.scopeTabTextActive]}>
                {s === 'friends' ? 'Friends' : s === 'city' ? 'City' : s === 'county' ? 'County' : 'State'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.scopeName}>{scopeLabel[scope]}</Text>

      <FlatList
        data={restData}
        keyExtractor={(u) => u.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={top ? (
          <View style={[styles.topCard, user?.id === top.id && styles.topCardSelf]}>
            <View style={styles.crown}>
              <Feather name="award" size={18} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.topRank}>#1</Text>
              <Text style={styles.topName}>{top.name}</Text>
              <Text style={styles.topMeta}>{top.city || top.county || 'Michigan'}</Text>
            </View>
            <View style={styles.hoursWrap}>
              <Text style={styles.hoursBig}>{top.total_hours}</Text>
              <Text style={styles.hoursLbl}>HRS</Text>
            </View>
          </View>
        ) : null}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => {
          const rank = index + 2;
          const isSelf = user?.id === item.id;
          return (
            <View style={[styles.row, isSelf && styles.rowSelf]}>
              <Text style={styles.rowRank}>#{rank}</Text>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={[styles.rowName, isSelf && { color: colors.cherryRed }]}>
                  {item.name}{isSelf ? ' (you)' : ''}
                </Text>
                <Text style={styles.rowMeta}>{item.city || item.county || 'Michigan'}</Text>
              </View>
              <Text style={styles.rowHours}>{item.total_hours}h</Text>
            </View>
          );
        }}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="award" size={28} color={colors.textTertiary} />
            <Text style={styles.emptyText}>No rankings here yet.</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  title: { ...font.h1, color: colors.textPrimary },
  scopeTabs: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    backgroundColor: colors.bgTertiary,
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: spacing.md,
  },
  scopeTab: {
    flex: 1, paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.pill,
  },
  scopeTabActive: { backgroundColor: colors.bgSecondary, ...shadow.ambient },
  scopeTabText: { ...font.label, color: colors.textSecondary },
  scopeTabTextActive: { color: colors.superiorBlue },
  scopeName: {
    ...font.h3,
    color: colors.textPrimary,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  topCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.superiorBlue,
    padding: spacing.lg, borderRadius: radius.lg,
    marginBottom: spacing.md, ...shadow.heavy, gap: spacing.md,
  },
  topCardSelf: { backgroundColor: colors.cherryRed },
  crown: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  topRank: { ...font.label, color: colors.sandstone, marginBottom: 4 },
  topName: { ...font.h2, color: colors.bg, marginBottom: 2 },
  topMeta: { ...font.caption, color: colors.sandstone },
  hoursWrap: { alignItems: 'flex-end' },
  hoursBig: { ...font.hero, fontSize: 40, lineHeight: 42, color: colors.bg },
  hoursLbl: { ...font.label, color: colors.sandstone, marginTop: 2 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.sm, ...shadow.ambient,
  },
  rowSelf: { backgroundColor: colors.cherryRedLight },
  rowRank: { ...font.h3, color: colors.textTertiary, width: 48 },
  rowName: { ...font.bodyBold, color: colors.textPrimary },
  rowMeta: { ...font.caption, color: colors.textSecondary },
  rowHours: { ...font.bodyBold, color: colors.superiorBlue, fontSize: 18 },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary },
});
