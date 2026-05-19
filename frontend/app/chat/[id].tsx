import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

type Msg = {
  id: string;
  text: string;
  user_id: string;
  user_name: string;
  user_role: 'volunteer' | 'nonprofit';
  created_at: string;
};

export default function OpportunityChat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, user } = useAuth();
  const router = useRouter();
  const [opp, setOpp] = useState<any>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const load = useCallback(async () => {
    try {
      const [oppRes, msgRes] = await Promise.all([
        api.get(`/opportunities/${id}`),
        api.get(`/opportunities/${id}/messages`),
      ]);
      setOpp(oppRes.data);
      setMessages(msgRes.data);
      setAccessError(null);
    } catch (e: any) {
      setAccessError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  }, [api, id]);

  useEffect(() => { load(); }, [load]);

  // Poll every 5s so messages from others appear (simple polling, no websockets needed)
  useEffect(() => {
    if (accessError) return;
    const t = setInterval(() => {
      api.get(`/opportunities/${id}/messages`)
        .then((r) => setMessages(r.data))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [api, id, accessError]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const { data } = await api.post(`/opportunities/${id}/messages`, { text });
      setMessages((m) => [...m, data]);
      setDraft('');
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (e: any) {
      Alert.alert('Could not send', formatApiError(e));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerWrap}>
        <ActivityIndicator color={colors.superiorBlue} />
      </View>
    );
  }

  if (accessError) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="back-btn" style={styles.iconBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Chat</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.centerWrap}>
          <Feather name="lock" size={32} color={colors.textTertiary} />
          <Text style={styles.lockedText}>{accessError}</Text>
          <TouchableOpacity style={styles.backToOpp} onPress={() => router.replace(`/opportunity/${id}`)}>
            <Text style={styles.backToOppText}>Go to opportunity</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="back-btn" style={styles.iconBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle} numberOfLines={1}>{opp?.title}</Text>
          <Text style={styles.topSub}>Crew chat · {opp?.nonprofit_name}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const isMe = item.user_id === user?.id;
            const isOrg = item.user_role === 'nonprofit';
            return (
              <View style={[styles.row, { justifyContent: isMe ? 'flex-end' : 'flex-start' }]}>
                {!isMe && (
                  <View style={[styles.avatar, isOrg && { backgroundColor: colors.cherryRedLight }]}>
                    {isOrg ? (
                      <Feather name="briefcase" size={14} color={colors.cherryRed} />
                    ) : (
                      <Text style={styles.avatarText}>{item.user_name?.[0]?.toUpperCase()}</Text>
                    )}
                  </View>
                )}
                <View style={[
                  styles.bubble,
                  isMe ? styles.bubbleMe : styles.bubbleThem,
                  isOrg && !isMe && styles.bubbleOrg,
                ]}>
                  {!isMe && (
                    <Text style={[styles.author, isOrg && { color: colors.cherryRed }]}>
                      {item.user_name}{isOrg ? ' · Host' : ''}
                    </Text>
                  )}
                  <Text style={[styles.text, isMe && { color: colors.bg }]}>{item.text}</Text>
                  <Text style={[styles.time, isMe && { color: colors.sandstone }]}>
                    {formatTime(item.created_at)}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={() => (
            <View style={styles.empty}>
              <Feather name="message-circle" size={32} color={colors.textTertiary} />
              <Text style={styles.emptyText}>Be the first to say hi.</Text>
            </View>
          )}
        />

        <View style={styles.composer}>
          <TextInput
            testID="chat-input"
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Message the crew..."
            placeholderTextColor={colors.textTertiary}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            testID="chat-send"
            style={[styles.sendBtn, !draft.trim() && { opacity: 0.4 }]}
            onPress={send}
            disabled={!draft.trim() || sending}
          >
            <Feather name="send" size={18} color={colors.bg} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch { return ''; }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  centerWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg, gap: spacing.sm, padding: spacing.lg },
  lockedText: { ...font.body, color: colors.textSecondary, textAlign: 'center' },
  backToOpp: { marginTop: spacing.md, backgroundColor: colors.superiorBlue, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm + 2, borderRadius: radius.pill },
  backToOppText: { ...font.bodyBold, color: colors.bg },
  topBar: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, gap: spacing.sm,
    backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary, ...shadow.ambient,
    alignItems: 'center', justifyContent: 'center',
  },
  topTitle: { ...font.bodyBold, color: colors.textPrimary, fontSize: 15 },
  topSub: { ...font.caption, color: colors.textSecondary, marginTop: 1 },
  list: { padding: spacing.md, paddingBottom: spacing.md, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: spacing.sm, gap: 6 },
  avatar: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.sandstone,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { ...font.bodyBold, fontSize: 12, color: colors.superiorBlue },
  bubble: { maxWidth: '78%', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2, borderRadius: radius.md },
  bubbleMe: { backgroundColor: colors.superiorBlue, borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: colors.bgSecondary, borderBottomLeftRadius: 4, ...shadow.ambient },
  bubbleOrg: { borderLeftWidth: 3, borderLeftColor: colors.cherryRed },
  author: { ...font.label, fontSize: 10, color: colors.textSecondary, marginBottom: 2 },
  text: { ...font.body, color: colors.textPrimary },
  time: { ...font.caption, fontSize: 10, color: colors.textTertiary, marginTop: 4, alignSelf: 'flex-end' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.xxl },
  emptyText: { ...font.body, color: colors.textTertiary },
  composer: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: spacing.sm, gap: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1, backgroundColor: colors.bgSecondary,
    borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    ...font.body, color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.border,
    maxHeight: 120,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.superiorBlue,
    alignItems: 'center', justifyContent: 'center',
  },
});
