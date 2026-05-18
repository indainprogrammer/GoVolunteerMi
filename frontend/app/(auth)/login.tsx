import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView,
  Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius } from '../../src/theme';
import { Logo } from '../../src/components/Logo';

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError('');
    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      // RouteGuard will handle navigation based on user role
    } catch (e: any) {
      setError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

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
          <Logo size={48} showWordmark style={{ marginBottom: spacing.lg }} />
          <Text style={styles.title}>Welcome{'\n'}back.</Text>
          <Text style={styles.subtitle}>Sign in to continue volunteering.</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="email-input"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="john.doe@mail.com"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              testID="password-input"
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Don't tell anyone!"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            testID="login-submit"
            style={styles.submit}
            onPress={onSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Text style={styles.submitText}>Sign in</Text>
            )}
          </TouchableOpacity>

          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Demo accounts</Text>
            <Text style={styles.demoText}>Volunteer: alex@test.com / password123</Text>
            <Text style={styles.demoText}>Nonprofit: nonprofit@test.com / password123</Text>
          </View>

          <TouchableOpacity
            style={styles.switchRow}
            onPress={() => router.replace('/(auth)/register?role=volunteer')}
          >
            <Text style={styles.switchText}>New here?</Text>
            <Text style={styles.switchLink}> Create account</Text>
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
    marginBottom: spacing.lg,
  },
  title: { ...font.hero, fontSize: 48, lineHeight: 50, color: colors.textPrimary, marginBottom: spacing.sm },
  subtitle: { ...font.bodyLarge, color: colors.textSecondary, marginBottom: spacing.xl },
  field: { marginBottom: spacing.md },
  label: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs + 2 },
  input: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...font.body,
    color: colors.textPrimary,
    borderWidth: 1, borderColor: colors.border,
  },
  error: { ...font.caption, color: colors.error, marginBottom: spacing.sm },
  submit: {
    backgroundColor: colors.superiorBlue,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  submitText: { ...font.bodyBold, color: colors.bg },
  demoBox: {
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: colors.bgTertiary,
    borderRadius: radius.md,
  },
  demoTitle: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs },
  demoText: { ...font.caption, color: colors.textSecondary },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  switchText: { ...font.body, color: colors.textSecondary },
  switchLink: { ...font.bodyBold, color: colors.superiorBlue },
});
