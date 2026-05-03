import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';
import { Logo } from '../../src/components/Logo';

const CATEGORIES = ['All', 'Food', 'Environment', 'Education', 'Animals', 'Community', 'Health', 'Youth', 'Seniors', 'Homelessness', 'Arts', 'Veterans', 'Disaster Relief', 'Mental Health', 'Literacy'];

export default function Home() {
  const router = useRouter();
  const { user, api } = useAuth();
  const [opps, setOpps] = useState<any[]>([]);
  const [category, setCategory] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const params: any = {};
      if (category !== 'All') params.category = category;
      const { data } = await api.get('/opportunities', { params });
      setOpps(data);
    } catch {
      setOpps([]);
    }
  }, [api, category]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Logo size={36} />
          <Text style={styles.brand}>MI Volunteer</Text>
        </View>
        <View>
          <Text style={styles.greet}>Hey, {user?.name?.split(' ')[0] || 'friend'}</Text>
          <Text style={styles.headline}>Find your next{'\n'}shift.</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {CATEGORIES.map((c) => {
          const active = c === category;
          return (
            <TouchableOpacity
              key={c}
              testID={`category-${c}`}
              onPress={() => setCategory(c)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={opps}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.superiorBlue} />}
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`opportunity-${item.id}`}
            style={styles.card}
            onPress={() => router.push(`/opportunity/${item.id}`)}
            activeOpacity={0.9}
          >
            {item.image_url ? (
              <Image source={{ uri: item.image_url }} style={styles.cardImage} />
            ) : (
              <View style={[styles.cardImage, { backgroundColor: colors.bgTertiary }]} />
            )}
            <View style={styles.cardBody}>
              <View style={styles.tagRow}>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{item.category}</Text>
                </View>
                <Text style={styles.date}>{formatDate(item.date)}</Text>
              </View>
              <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.cardOrg} numberOfLines={1}>{item.nonprofit_name}</Text>
              <View style={styles.metaRow}>
                <Feather name="map-pin" size={12} color={colors.textSecondary} />
                <Text style={styles.metaText}>{item.city}, {item.county} Co.</Text>
                <Feather name="clock" size={12} color={colors.textSecondary} style={{ marginLeft: spacing.md }} />
                <Text style={styles.metaText}>{item.start_time}–{item.end_time}</Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="inbox" size={32} color={colors.textTertiary} />
            <Text style={styles.emptyText}>
              {loading ? 'Loading opportunities...' : 'No opportunities in this category yet.'}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function formatDate(d: string) {
  try {
    const date = new Date(d);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return d;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  brand: { ...font.bodyBold, color: colors.superiorBlue, fontSize: 15 },
  greet: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  headline: { ...font.h1, color: colors.textPrimary },
  chipsRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: spacing.sm },
  chip: {
    minWidth: 108,
    minHeight: 50,
    maxHeight: 50,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary,
    borderWidth: 1, borderColor: colors.border,
    marginRight: spacing.sm,
  },
  chipActive: { backgroundColor: colors.superiorBlue, borderColor: colors.superiorBlue },
  chipText: { ...font.bodyMedium, fontSize: 14, color: colors.textSecondary },
  chipTextActive: { color: colors.bg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.ambient,
    marginBottom: spacing.md,
  },
  cardImage: { width: '100%', height: 150 },
  cardBody: { padding: spacing.md },
  tagRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  tag: {
    backgroundColor: colors.cherryRedLight,
    paddingHorizontal: spacing.sm + 4, paddingVertical: 10,
    borderRadius: radius.sm,
  },
  tagText: { ...font.label, color: colors.cherryRed, fontSize: 10 },
  date: { ...font.label, color: colors.textSecondary },
  cardTitle: { ...font.h3, color: colors.textPrimary, marginBottom: 2 },
  cardOrg: { ...font.body, color: colors.textSecondary, marginBottom: spacing.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { ...font.caption, color: colors.textSecondary, marginLeft: 4 },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.md },
  emptyText: { ...font.body, color: colors.textTertiary, textAlign: 'center' },
});
