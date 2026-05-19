import React, { useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Modal,
  KeyboardAvoidingView, Platform, Alert, RefreshControl, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius, shadow } from '../../src/theme';

export default function Hours() {
  const { api, user, refreshMe } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [myOpps, setMyOpps] = useState<any[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [modal, setModal] = useState(false);
  const [selectedOppId, setSelectedOppId] = useState<string | null>(null);
  const [hoursStr, setHoursStr] = useState('');
  const [note, setNote] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [l, s, st] = await Promise.all([
        api.get('/hours/mine'),
        api.get('/my/signups'),
        api.get('/streak/mine').catch(() => ({ data: { streak: 0 } })),
      ]);
      setLogs(l.data);
      setMyOpps(s.data);
      setStreak(st.data?.streak || 0);
      await refreshMe();
    } catch {}
  }, [api, refreshMe]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const submit = async () => {
    if (!selectedOppId) {
      Alert.alert('Pick one', 'Select an opportunity to log hours for.');
      return;
    }
    const hours = parseFloat(hoursStr);
    if (!hours || hours <= 0 || hours > 24) {
      Alert.alert('Invalid', 'Enter hours between 0 and 24');
      return;
    }
    try {
      await api.post('/hours/submit', {
        opportunity_id: selectedOppId,
        hours,
        note,
      });
      setModal(false);
      setSelectedOppId(null);
      setHoursStr('');
      setNote('');
      load();
      Alert.alert('Sent', 'Your hours were sent to the nonprofit for approval.');
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    }
  };

  const approved = logs.filter((l) => l.status === 'approved').reduce((s, l) => s + l.hours, 0);
  const pending = logs.filter((l) => l.status === 'pending').reduce((s, l) => s + l.hours, 0);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={logs}
        keyExtractor={(l) => l.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <Text style={styles.label}>YOUR IMPACT</Text>
            <View style={styles.heroCard}>
              <Text style={styles.heroLabel}>TOTAL HOURS APPROVED</Text>
              <Text style={styles.heroNum}>{(user?.total_hours || 0).toFixed(1)}</Text>
              <View style={styles.heroRow}>
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatNum}>{pending.toFixed(1)}</Text>
                  <Text style={styles.heroStatLbl}>PENDING</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatNum}>{approved.toFixed(1)}</Text>
                  <Text style={styles.heroStatLbl}>APPROVED</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.heroStat}>
                  <Text style={styles.heroStatNum}>{logs.length}</Text>
                  <Text style={styles.heroStatLbl}>SHIFTS</Text>
                </View>
              </View>
            </View>

            <View style={styles.streakCard}>
              <View style={styles.streakIconWrap}>
                <Feather name="zap" size={24} color={colors.cherryRed} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.streakNum} testID="streak-count">
                  {streak} <Text style={styles.streakUnit}>{streak === 1 ? 'streak' : 'streaks'}</Text>
                </Text>
                <Text style={styles.streakMeta}>
                  {streak === 0
                    ? 'Log approved hours in the next 14 days to start a streak.'
                    : `${streak * 2}-week streak alive. Log approved hours every 2 weeks to keep it.`}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              testID="log-hours-btn"
              style={styles.logBtn}
              onPress={() => setModal(true)}
            >
              <Feather name="plus" size={20} color={colors.bg} />
              <Text style={styles.logBtnText}>Log hours</Text>
            </TouchableOpacity>

            <Text style={[styles.label, { marginTop: spacing.lg, marginBottom: spacing.sm }]}>
              HISTORY
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.logRow}>
            <View style={[styles.dot, {
              backgroundColor: item.status === 'approved' ? colors.success
                : item.status === 'pending' ? colors.warning : colors.error,
            }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.logTitle} numberOfLines={1}>{item.opportunity_title}</Text>
              <Text style={styles.logMeta}>
                {item.status.toUpperCase()} · {new Date(item.submitted_at).toLocaleDateString()}
              </Text>
              {item.note ? <Text style={styles.logNote} numberOfLines={1}>"{item.note}"</Text> : null}
            </View>
            <Text style={styles.logHours}>{item.hours}h</Text>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Feather name="clock" size={28} color={colors.textTertiary} />
            <Text style={styles.emptyText}>Log your first volunteer hours above.</Text>
          </View>
        )}
      />

      <Modal visible={modal} animationType="slide" transparent onRequestClose={() => setModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalBg}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Log hours</Text>
              <TouchableOpacity testID="close-modal" onPress={() => setModal(false)}>
                <Feather name="x" size={22} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.formLabel}>Opportunity</Text>
            <ScrollView style={{ maxHeight: 180 }}>
              {myOpps.length === 0 ? (
                <Text style={styles.formHint}>Sign up for an opportunity first.</Text>
              ) : (
                myOpps.map((o) => (
                  <TouchableOpacity
                    key={o.id}
                    testID={`opp-option-${o.id}`}
                    style={[styles.oppOption, selectedOppId === o.id && styles.oppOptionActive]}
                    onPress={() => setSelectedOppId(o.id)}
                  >
                    <Text style={[styles.oppOptionText, selectedOppId === o.id && { color: colors.bg }]}>
                      {o.title}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <Text style={styles.formLabel}>Hours (0.5 - 24)</Text>
            <TextInput
              testID="hours-input"
              style={styles.input}
              value={hoursStr}
              onChangeText={setHoursStr}
              keyboardType="decimal-pad"
              placeholder="e.g. 3.5"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={styles.formLabel}>Note (optional)</Text>
            <TextInput
              style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]}
              value={note}
              onChangeText={setNote}
              multiline
              placeholder="Brief note about your shift..."
              placeholderTextColor={colors.textTertiary}
            />

            <TouchableOpacity testID="submit-hours" style={styles.submitBtn} onPress={submit}>
              <Text style={styles.submitText}>Submit for approval</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.sm },
  heroCard: {
    backgroundColor: colors.superiorBlue,
    padding: spacing.lg,
    borderRadius: radius.lg,
    ...shadow.heavy,
    marginBottom: spacing.md,
  },
  heroLabel: { ...font.label, color: colors.sandstone, marginBottom: spacing.xs },
  heroNum: { ...font.hero, fontSize: 72, lineHeight: 74, color: colors.bg, marginBottom: spacing.md },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroStat: { flex: 1 },
  heroStatNum: { ...font.h3, color: colors.bg },
  heroStatLbl: { ...font.label, color: colors.sandstone, fontSize: 10, marginTop: 2 },
  divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'stretch' },
  streakCard: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.md, ...shadow.ambient,
    borderLeftWidth: 4, borderLeftColor: colors.cherryRed,
  },
  streakIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.cherryRedLight,
    alignItems: 'center', justifyContent: 'center',
  },
  streakNum: { ...font.h2, color: colors.textPrimary },
  streakUnit: { ...font.bodyMedium, color: colors.textSecondary, fontSize: 16 },
  streakMeta: { ...font.caption, color: colors.textSecondary, marginTop: 2 },
  logBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    backgroundColor: colors.cherryRed,
    paddingVertical: spacing.md, borderRadius: radius.pill,
  },
  logBtnText: { ...font.bodyBold, color: colors.bg },
  logRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.bgSecondary,
    padding: spacing.md, borderRadius: radius.md,
    marginBottom: spacing.sm, gap: spacing.md,
    ...shadow.ambient,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  logTitle: { ...font.bodyBold, color: colors.textPrimary },
  logMeta: { ...font.caption, color: colors.textSecondary, marginTop: 2 },
  logNote: { ...font.caption, color: colors.textTertiary, marginTop: 2, fontStyle: 'italic' },
  logHours: { ...font.h3, color: colors.superiorBlue },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { ...font.body, color: colors.textTertiary },

  modalBg: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 19, 26, 0.5)' },
  modalCard: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { ...font.h2, color: colors.textPrimary },
  formLabel: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs, marginTop: spacing.sm },
  formHint: { ...font.caption, color: colors.textTertiary, padding: spacing.sm },
  oppOption: {
    backgroundColor: colors.bgSecondary,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.sm + 4, borderRadius: radius.sm,
    marginBottom: spacing.xs,
  },
  oppOptionActive: { backgroundColor: colors.superiorBlue, borderColor: colors.superiorBlue },
  oppOptionText: { ...font.bodyMedium, color: colors.textPrimary, fontSize: 14 },
  input: {
    backgroundColor: colors.bgSecondary,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 4,
    ...font.body, color: colors.textPrimary,
  },
  submitBtn: {
    backgroundColor: colors.cherryRed,
    borderRadius: radius.pill, paddingVertical: spacing.md,
    alignItems: 'center', marginTop: spacing.md,
  },
  submitText: { ...font.bodyBold, color: colors.bg },
});
