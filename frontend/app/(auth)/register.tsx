import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError, Role } from '../../src/auth';
import { colors, font, spacing, radius } from '../../src/theme';
import { Logo } from '../../src/components/Logo';

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const role: Role = (params.role === 'nonprofit' ? 'nonprofit' : 'volunteer') as Role;

  const [form, setForm] = useState({
    email: '',
    password: '',
    name: '',
    city: '',
    county: '',
    org_name: '',
    org_description: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async () => {
    setError('');
    if (!form.email || !form.password || !form.name) {
      setError('Name, email and password are required');
      return;
    }
    if (role === 'volunteer' && (!form.city || !form.county)) {
      setError('City and county are required so we can rank you locally');
      return;
    }
    if (role === 'nonprofit' && !form.org_name) {
      setError('Organization name is required');
      return;
    }

    setLoading(true);
    try {
      await register({ ...form, role });
      router.replace('/(auth)/verify');
    } catch (e: any) {
      setError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const isVolunteer = role === 'volunteer';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="back-button" style={styles.back} onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color={colors.textPrimary} />
          </TouchableOpacity>

          <Logo size={44} showWordmark style={{ marginBottom: spacing.md }} />

          <View style={[styles.pill, isVolunteer ? styles.pillBlue : styles.pillRed]}>
            <Text style={[styles.pillText, { color: isVolunteer ? colors.bg : colors.cherryRed }]}>
              {isVolunteer ? 'VOLUNTEER SIGNUP' : 'NONPROFIT SIGNUP'}
            </Text>
          </View>

          <Text style={styles.title}>
            {isVolunteer ? 'Show up.\nLog hours.\nLead Michigan.' : 'Post work.\nBuild crews.\nGrow impact.'}
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>{isVolunteer ? 'Your name' : 'Your name'}</Text>
            <TextInput
              testID="name-input"
              style={styles.input}
              value={form.name}
              onChangeText={(v) => set('name', v)}
              placeholder={isVolunteer ? 'Alex Johnson' : 'Volunteer Coordinator'}
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          {!isVolunteer && (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Organization name</Text>
                <TextInput
                  testID="org-name-input"
                  style={styles.input}
                  value={form.org_name}
                  onChangeText={(v) => set('org_name', v)}
                  placeholder="e.g., Detroit Food Co-op"
                  placeholderTextColor={colors.textTertiary}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>What does your org do?</Text>
                <TextInput
                  testID="org-desc-input"
                  style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                  value={form.org_description}
                  onChangeText={(v) => set('org_description', v)}
                  multiline
                  placeholder="Short description..."
                  placeholderTextColor={colors.textTertiary}
                />
              </View>
            </>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="email-input"
              style={styles.input}
              value={form.email}
              onChangeText={(v) => set('email', v)}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              testID="password-input"
              style={styles.input}
              value={form.password}
              onChangeText={(v) => set('password', v)}
              secureTextEntry
              placeholder="At least 6 characters"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.field, { flex: 1, marginRight: spacing.sm }]}>
              <Text style={styles.label}>City (MI)</Text>
              <TextInput
                testID="city-input"
                style={styles.input}
                value={form.city}
                onChangeText={(v) => set('city', v)}
                placeholder="Detroit"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
            <View style={[styles.field, { flex: 1, marginLeft: spacing.sm }]}>
              <Text style={styles.label}>County</Text>
              <TextInput
                testID="county-input"
                style={styles.input}
                value={form.county}
                onChangeText={(v) => set('county', v)}
                placeholder="Wayne"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            testID="register-submit"
            style={[styles.submit, { backgroundColor: isVolunteer ? colors.superiorBlue : colors.cherryRed }]}
            onPress={onSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Text style={styles.submitText}>Create account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>Have an account?</Text>
            <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.switchLink}> Sign in</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={{ alignSelf: 'center', marginTop: spacing.md }}
            onPress={() => router.replace(`/(auth)/register?role=${isVolunteer ? 'nonprofit' : 'volunteer'}`)}
          >
            <Text style={styles.switchLink}>
              Switch to {isVolunteer ? 'nonprofit' : 'volunteer'} signup
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  back: {
    width: 40, height: 40, borderRadius: radius.pill,
    backgroundColor: colors.bgSecondary, justifyContent: 'center', alignItems: 'center',
    marginBottom: spacing.md,
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill, marginBottom: spacing.md,
  },
  pillBlue: { backgroundColor: colors.superiorBlue },
  pillRed: { backgroundColor: colors.cherryRedLight },
  pillText: { ...font.label, letterSpacing: 1.2 },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.xl },
  field: { marginBottom: spacing.md },
  row: { flexDirection: 'row' },
  label: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs + 2 },
  input: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    ...font.body, color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.border,
  },
  error: { ...font.caption, color: colors.error, marginBottom: spacing.sm },
  submit: {
    borderRadius: radius.pill, paddingVertical: spacing.md,
    alignItems: 'center', marginTop: spacing.md,
  },
  submitText: { ...font.bodyBold, color: colors.bg },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.lg },
  switchText: { ...font.body, color: colors.textSecondary },
  switchLink: { ...font.bodyBold, color: colors.superiorBlue },
});
