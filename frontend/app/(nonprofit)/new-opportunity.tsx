import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius } from '../../src/theme';

const CATEGORIES = ['Food', 'Environment', 'Education', 'Animals', 'Community', 'Health', 'Youth'];

export default function NewOpportunity() {
  const { api } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    title: '', description: '', category: 'Community',
    city: '', county: '', address: '',
    date: '', start_time: '', end_time: '',
    volunteers_needed: '10',
    image_url: '',
  });
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.title || !form.description || !form.city || !form.county || !form.date) {
      Alert.alert('Missing', 'Title, description, city, county and date are required.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/opportunities', {
        ...form,
        volunteers_needed: parseInt(form.volunteers_needed || '10', 10),
      });
      Alert.alert('Posted', 'Volunteers can now find this opportunity.');
      router.replace('/(nonprofit)/dashboard');
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>POST NEW</Text>
          <Text style={styles.title}>Create an{'\n'}opportunity.</Text>

          <Field label="Title" value={form.title} onChange={(v) => set('title', v)} placeholder="e.g., Community Garden Workday" testID="title-input" />
          <Field label="Description" value={form.description} onChange={(v) => set('description', v)} placeholder="What volunteers will do..." multiline testID="desc-input" />

          <Text style={styles.fieldLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                testID={`cat-${c}`}
                onPress={() => set('category', c)}
                style={[styles.chip, form.category === c && styles.chipActive]}
              >
                <Text style={[styles.chipText, form.category === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.row2}>
            <Field label="City" value={form.city} onChange={(v) => set('city', v)} placeholder="Detroit" testID="city-input" half />
            <Field label="County" value={form.county} onChange={(v) => set('county', v)} placeholder="Wayne" testID="county-input" half />
          </View>

          <Field label="Address" value={form.address} onChange={(v) => set('address', v)} placeholder="123 Main St, Detroit, MI" testID="address-input" />
          <Field label="Date (YYYY-MM-DD)" value={form.date} onChange={(v) => set('date', v)} placeholder="2026-05-15" testID="date-input" />

          <View style={styles.row2}>
            <Field label="Start" value={form.start_time} onChange={(v) => set('start_time', v)} placeholder="09:00" testID="start-input" half />
            <Field label="End" value={form.end_time} onChange={(v) => set('end_time', v)} placeholder="13:00" testID="end-input" half />
          </View>

          <Field label="Volunteers needed" value={form.volunteers_needed} onChange={(v) => set('volunteers_needed', v)} placeholder="10" keyboardType="numeric" testID="needed-input" />
          <Field label="Image URL (optional)" value={form.image_url} onChange={(v) => set('image_url', v)} placeholder="https://..." testID="image-input" />

          <TouchableOpacity
            testID="post-submit"
            style={styles.submit}
            onPress={submit}
            disabled={loading}
          >
            <Text style={styles.submitText}>{loading ? 'Posting...' : 'Post opportunity'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({
  label, value, onChange, placeholder, multiline, half, keyboardType, testID,
}: any) {
  return (
    <View style={[styles.field, half && { flex: 1 }]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        multiline={multiline}
        keyboardType={keyboardType}
        style={[styles.input, multiline && { minHeight: 90, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: { ...font.label, color: colors.textTertiary, marginBottom: spacing.xs },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.lg },
  field: { marginBottom: spacing.md },
  row2: { flexDirection: 'row', gap: spacing.sm },
  fieldLabel: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs + 2 },
  input: {
    backgroundColor: colors.bgSecondary,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md, padding: spacing.md,
    ...font.body, color: colors.textPrimary,
  },
  chip: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  chipActive: { backgroundColor: colors.cherryRed, borderColor: colors.cherryRed },
  chipText: { ...font.bodyMedium, fontSize: 13, color: colors.textSecondary },
  chipTextActive: { color: colors.bg },
  submit: {
    backgroundColor: colors.cherryRed,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  submitText: { ...font.bodyBold, color: colors.bg },
});
