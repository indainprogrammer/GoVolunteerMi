import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useAuth, formatApiError } from '../../src/auth';
import { colors, font, spacing, radius } from '../../src/theme';

export default function Verify() {
  const router = useRouter();
  const { user, api, refreshMe } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (code.length !== 6) {
      setError('Enter the 6-digit code from your email');
      return;
    }
    setLoading(true);
    try {
      await api.post('/auth/verify', { code });
      await refreshMe();
      if (user?.role === 'volunteer') router.replace('/(volunteer)/home');
      else router.replace('/(nonprofit)/dashboard');
    } catch (e: any) {
      setError(formatApiError(e));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-code');
      Alert.alert('Sent', 'A new code is on its way to your inbox.');
    } catch (e: any) {
      Alert.alert('Error', formatApiError(e));
    } finally {
      setResending(false);
    }
  };

  const skip = () => {
    if (user?.role === 'volunteer') router.replace('/(volunteer)/home');
    else router.replace('/(nonprofit)/dashboard');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.iconWrap}>
            <Feather name="mail" size={36} color={colors.superiorBlue} />
          </View>
          <Text style={styles.title}>Check{'\n'}your inbox.</Text>
          <Text style={styles.sub}>
            We sent a 6-digit code to <Text style={styles.email}>{user?.email}</Text>.
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>VERIFICATION CODE</Text>
            <TextInput
              testID="code-input"
              style={styles.codeInput}
              value={code}
              onChangeText={(v) => setCode(v.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="000000"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            testID="verify-submit"
            style={styles.submit}
            onPress={submit}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color={colors.bg} />
              : <Text style={styles.submitText}>Confirm</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            testID="resend-code"
            style={{ alignSelf: 'center', marginTop: spacing.md }}
            onPress={resend}
            disabled={resending}
          >
            <Text style={styles.resendText}>
              {resending ? 'Sending...' : "Didn't get it? Resend code"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="skip-verify"
            style={{ alignSelf: 'center', marginTop: spacing.lg }}
            onPress={skip}
          >
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl },
  iconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.bgTertiary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: { ...font.h1, color: colors.textPrimary, marginBottom: spacing.sm },
  sub: { ...font.bodyLarge, color: colors.textSecondary, marginBottom: spacing.xl },
  email: { ...font.bodyBold, color: colors.textPrimary },
  field: { marginBottom: spacing.md },
  label: { ...font.label, color: colors.textSecondary, marginBottom: spacing.xs + 2 },
  codeInput: {
    backgroundColor: colors.bgSecondary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md + 4,
    fontSize: 36, letterSpacing: 8,
    fontFamily: 'Outfit_700Bold',
    color: colors.textPrimary, textAlign: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  error: { ...font.caption, color: colors.error, marginBottom: spacing.sm },
  submit: {
    backgroundColor: colors.superiorBlue,
    borderRadius: radius.pill, paddingVertical: spacing.md,
    alignItems: 'center', marginTop: spacing.md,
  },
  submitText: { ...font.bodyBold, color: colors.bg },
  resendText: { ...font.bodyBold, color: colors.superiorBlue },
  skipText: { ...font.body, color: colors.textTertiary },
});
