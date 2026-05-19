import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Alert,
  ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

export default function OpportunityDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, user } = useAuth();
  const router = useRouter();         
  const [opp, setOpp] = useState<any>(null);
  const [co, setCo] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedUp, setSignedUp] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/opportunities/${id}`);
      setOpp(data);
    } catch {
      setOpp(null);
      setLoading(false);
      return;
    }
    if (user?.role === 'volunteer') {
      try {
        const mine = await api.get('/my/signups');
        setSignedUp(mine.data.some((o: any) => o.id === id));
      } catch {}
      try {
        const coVol = await api.get(`/opportunities/${id}/co-volunteers`);
        setCo(coVol.data);
      } catch {}
    }
    setLoading(false);
  }, [api, id, user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleSignup = async () => {
    try {
      if (signedUp) {
        await api.delete(`/opportunities/${id}/signup`);
        setSignedUp(false);
      } else {
        await api.post(`/opportunities/${id}/signup`);
        setSignedUp(true);
      }
      load();
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  const sendInvite = async () => {
    if (!inviteEmail) return;
    try {
      await api.post(`/opportunities/${id}/invite`, { target_email: inviteEmail.trim() });
      setInviteEmail('');
      setInviteOpen(false);
      Alert.alert('Sent', 'Invite sent to your friend.');
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.superiorBlue} />
      </View>
    );
  }

  if (!opp) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <Text style={{ padding: spacing.lg, ...font.body }}>Opportunity not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={{ flex: 1 }}>
        <View>
          {opp.image_url ? (
            <Image source={{ uri: opp.image_url }} style={styles.hero} />
          ) : (
            <View style={[styles.hero, { backgroundColor: colors.bgTertiary }]} />
          )}
          <SafeAreaView style={styles.topBar} edges={['top']}>
            <TouchableOpacity testID="back-btn" style={styles.iconBtn} onPress={() => router.back()}>
              <Feather name="arrow-left" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                testID="chat-btn"
                style={styles.iconBtn}
                onPress={() => router.push(`/chat/${id}`)}
              >
                <Feather name="message-circle" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
              {user?.role === 'volunteer' && (
                <TouchableOpacity
                  testID="invite-btn"
                  style={styles.iconBtn}
                  onPress={() => setInviteOpen(true)}
                >
                  <Feather name="user-plus" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              )}
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          <View style={styles.tagRow}>
            <View style={styles.tag}><Text style={styles.tagText}>{opp.category}</Text></View>
            <Text style={styles.date}>{opp.date}</Text>
          </View>
          <Text style={styles.title}>{opp.title}</Text>
          <Text style={styles.org}>{opp.nonprofit_name}</Text>

          <View style={styles.infoRow}>
            <Feather name="map-pin" size={16} color={colors.textSecondary} />
            <Text style={styles.infoText}>{opp.address || `${opp.city}, ${opp.county} Co.`}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="clock" size={16} color={colors.textSecondary} />
            <Text style={styles.infoText}>{opp.start_time} – {opp.end_time}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="users" size={16} color={colors.textSecondary} />
            <Text style={styles.infoText}>Needs {opp.volunteers_needed} · {opp.signups?.length || 0} signed up</Text>
          </View>

          <Text style={styles.sectionLabel}>ABOUT THIS SHIFT</Text>
          <Text style={styles.desc}>{opp.description}</Text>

          {user?.role === 'volunteer' && co.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>CO-VOLUNTEERS (FRIENDS)</Text>
              <View style={styles.avatarStack}>
                {co.slice(0, 6).map((c: any, idx: number) => (
                  <View key={c.id} style={[styles.friendAvatar, { marginLeft: idx === 0 ? 0 : -12 }]}>
                    <Text style={styles.friendAvatarText}>{c.name?.[0]}</Text>
                  </View>
                ))}
                <Text style={styles.coText}>
                  {co.length === 1 ? `${co[0].name} is in` : `${co.length} friends are in`}
                </Text>
              </View>
            </>
          )}

          {opp.signups && opp.signups.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>VOLUNTEERS ({opp.signups.length})</Text>
              <View style={styles.signupList}>
                {opp.signups.map((s: any) => (
                  <View key={s.id} style={styles.signupPill}>
                    <Text style={styles.signupPillText}>{s.name}</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {user?.role === 'volunteer' && (
        <SafeAreaView style={styles.ctaWrap} edges={['bottom']}>
          <TouchableOpacity
            testID="signup-btn"
            style={[styles.cta, signedUp && styles.ctaActive]}
            onPress={toggleSignup}
          >
            <Feather
              name={signedUp ? 'check' : 'plus'}
              size={20}
              color={signedUp ? colors.bg : colors.bg}
            />
            <Text style={styles.ctaText}>
              {signedUp ? 'You\'re signed up — tap to cancel' : 'Sign up for this shift'}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      )}

      <Modal visible={inviteOpen} animationType="slide" transparent onRequestClose={() => setInviteOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBg}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invite a friend</Text>
              <TouchableOpacity onPress={() => setInviteOpen(false)}>
                <Feather name="x" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.formLabel}>Friend&apos;s email</Text>
            <TextInput
              testID="invite-email-input"
              value={inviteEmail}
              onChangeText={setInviteEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
              placeholder="jamie@test.com"
              placeholderTextColor={colors.textTertiary}
            />
            <TouchableOpacity testID="send-invite-btn" style={styles.submit} onPress={sendInvite}>
              <Text style={styles.submitText}>Send invite</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  hero: { width: '100%', height: 280 },
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.bg,
    alignItems: 'center', justifyContent: 'center',
    ...shadow.ambient,
  },
  body: { padding: spacing.lg, paddingBottom: 120 },
  tagRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  tag: {
    backgroundColor: colors.cherryRedLight,
    paddingHorizontal: spacing.sm + 4, paddingVertical: 4,
    borderRadius: radius.sm,
  },
  tagText: { ...font.label, color: colors.cherryRed, fontSize: 10 },
  date: { ...font.label, color: colors.textSecondary },
  title: { ...font.h1, fontSize: 32, lineHeight: 36, color: colors.textPrimary, marginBottom: spacing.xs },
  org: { ...font.bodyLarge, color: colors.superiorBlue, marginBottom: spacing.md },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  infoText: { ...font.body, color: colors.textSecondary },
  sectionLabel: { ...font.label, color: colors.textTertiary, marginTop: spacing.lg, marginBottom: spacing.sm },
  desc: { ...font.body, color: colors.textPrimary, lineHeight: 24 },
  avatarStack: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  friendAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.sandstone,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: colors.bg,
  },
  friendAvatarText: { ...font.bodyBold, color: colors.superiorBlue, fontSize: 14 },
  coText: { ...font.body, color: colors.textPrimary, marginLeft: spacing.sm },
  signupList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  signupPill: {
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.sm + 2, paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border,
  },
  signupPillText: { ...font.caption, color: colors.textPrimary },
  ctaWrap: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.bg, padding: spacing.md,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  cta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.superiorBlue,
    paddingVertical: spacing.md, borderRadius: radius.pill,
  },
  ctaActive: { backgroundColor: colors.success },
  ctaText: { ...font.bodyBold, color: colors.bg, fontSize: 15 },

  modalBg: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 19, 26, 0.5)' },
  modalCard: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg, paddingBottom: spacing.xl,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...font.h2, color: colors.textPrimary },
  formLabel: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.bgSecondary,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: spacing.md,
    ...font.body, color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  submit: {
    backgroundColor: colors.superiorBlue,
    borderRadius: radius.pill, paddingVertical: spacing.md,
    alignItems: 'center',
  },
  submitText: { ...font.bodyBold, color: colors.bg },
});
