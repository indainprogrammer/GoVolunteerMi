import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert,
  RefreshControl, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

type Tab = 'friends' | 'requests' | 'invites';

export default function CoVolunteer() {
  const { api } = useAuth();
  const [tab, setTab] = useState<Tab>('friends');
  const [friends, setFriends] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [f, r, i] = await Promise.all([
        api.get('/friends'),
        api.get('/friends/requests'),
        api.get('/my/invites'),
      ]);
      setFriends(f.data);
      setRequests(r.data);
      setInvites(i.data);
    } catch {}
  }, [api]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const sendRequest = async () => {
    if (!email) return;
    try {
      await api.post('/friends/request', { target_email: email.trim() });
      setEmail('');
      Alert.alert('Sent', 'Friend request sent');
      load();
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  const accept = async (id: string) => {
    try {
      await api.post(`/friends/accept/${id}`);
      load();
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.label}>COMMUNITY</Text>
          <Text style={styles.title}>Co-Volunteer</Text>
          <Text style={styles.sub}>Volunteer with the people you like showing up with.</Text>
        </View>

        <View style={styles.addBox}>
          <TextInput
            testID="add-friend-input"
            value={email}
            onChangeText={setEmail}
            placeholder="Friend's email — e.g., jamie@test.com"
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.addInput}
          />
          <TouchableOpacity testID="add-friend-btn" style={styles.addBtn} onPress={sendRequest}>
            <Feather name="user-plus" size={18} color={colors.bg} />
          </TouchableOpacity>
        </View>

        <View style={styles.tabs}>
          {(['friends', 'requests', 'invites'] as Tab[]).map((t) => {
            const active = tab === t;
            const count = t === 'requests' ? requests.length : t === 'invites' ? invites.length : friends.length;
            return (
              <TouchableOpacity
                key={t}
                testID={`tab-${t}`}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => setTab(t)}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t === 'friends' ? 'Friends' : t === 'requests' ? 'Requests' : 'Invites'} · {count}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {tab === 'friends' && (
          <FlatList
            data={friends}
            keyExtractor={(f) => f.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.name?.[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{item.name}</Text>
                  <Text style={styles.rowMeta}>{item.city || 'Michigan'} · {item.total_hours?.toFixed?.(1) || 0}h</Text>
                </View>
                <Feather name="check-circle" size={18} color={colors.success} />
              </View>
            )}
            ListEmptyComponent={<EmptyState icon="users" text="No co-volunteers yet. Invite one above." />}
          />
        )}

        {tab === 'requests' && (
          <FlatList
            data={requests}
            keyExtractor={(r) => r.request_id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{item.from_name?.[0]}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{item.from_name}</Text>
                  <Text style={styles.rowMeta}>{item.from_email}</Text>
                </View>
                <TouchableOpacity
                  testID={`accept-${item.request_id}`}
                  style={styles.acceptBtn}
                  onPress={() => accept(item.request_id)}
                >
                  <Text style={styles.acceptText}>Accept</Text>
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={<EmptyState icon="inbox" text="No pending requests." />}
          />
        )}

        {tab === 'invites' && (
          <FlatList
            data={invites}
            keyExtractor={(iv) => iv.invite_id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={[styles.avatar, { backgroundColor: colors.cherryRedLight }]}>
                  <Feather name="mail" size={18} color={colors.cherryRed} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>{item.from_name} invited you</Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>{item.opportunity?.title}</Text>
                </View>
              </View>
            )}
            ListEmptyComponent={<EmptyState icon="mail" text="No invites right now." />}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function EmptyState({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={styles.empty}>
      <Feather name={icon} size={32} color={colors.textTertiary} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing.lg, paddingBottom: spacing.md },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.xs },
  sub: { ...font.body, color: colors.textSecondary },
  addBox: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  addInput: {
    flex: 1,
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 4,
    ...font.body, color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.border,
  },
  addBtn: {
    backgroundColor: colors.superiorBlue,
    width: 48, height: 48,
    borderRadius: radius.md,
    justifyContent: 'center', alignItems: 'center',
  },
  tabs: { flexDirection: 'row', marginHorizontal: spacing.lg, gap: spacing.sm, marginBottom: spacing.md },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.pill,
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: colors.superiorBlue, borderColor: colors.superiorBlue },
  tabText: { ...font.label, color: colors.textSecondary },
  tabTextActive: { color: colors.bg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.sm, ...shadow.ambient,
  },
  avatar: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.sandstone,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { ...font.bodyBold, color: colors.superiorBlue },
  rowName: { ...font.bodyBold, color: colors.textPrimary },
  rowMeta: { ...font.caption, color: colors.textSecondary },
  acceptBtn: {
    backgroundColor: colors.michiganPine,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  acceptText: { ...font.bodyBold, fontSize: 13, color: colors.bg },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary },
});
