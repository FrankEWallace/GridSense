import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {useAuth} from '../../context/AuthContext';

const NAVY = '#1A2E4A';
const TEAL = '#00D4A3';

export default function LoginScreen() {
  const {login, isLoading, error} = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = email.trim().length > 0 && password.length > 0 && !isLoading;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled">

        <View style={styles.logoSection}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconEmoji}>⚡</Text>
          </View>
          <Text style={styles.appName}>GridSense</Text>
          <Text style={styles.tagline}>Smart Infrastructure Monitor</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor="rgba(255,255,255,0.35)"
              placeholder="you@example.com"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholderTextColor="rgba(255,255,255,0.35)"
              placeholder="••••••••"
            />
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Text style={styles.errorText}>⚠ {error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.btn, !canSubmit && styles.btnDisabled]}
            onPress={() => login(email.trim(), password)}
            disabled={!canSubmit}
            activeOpacity={0.8}>
            {isLoading ? (
              <ActivityIndicator color={NAVY} />
            ) : (
              <Text style={styles.btnText}>Sign In</Text>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>GridSense · Majisense Technologies Ltd</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: NAVY},
  scroll: {flexGrow: 1, justifyContent: 'space-between', paddingVertical: 48},
  logoSection: {alignItems: 'center', paddingHorizontal: 24},
  iconCircle: {
    width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(0,212,163,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  iconEmoji: {fontSize: 48},
  appName: {fontSize: 34, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.5},
  tagline: {fontSize: 14, color: 'rgba(255,255,255,0.55)', marginTop: 4},
  form: {paddingHorizontal: 28, gap: 16},
  field: {gap: 6},
  label: {fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.65)', textTransform: 'uppercase', letterSpacing: 0.5},
  input: {
    padding: 16, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    color: '#FFFFFF', fontSize: 16,
  },
  errorRow: {
    backgroundColor: 'rgba(255,59,48,0.12)', borderRadius: 10,
    padding: 12, borderWidth: 1, borderColor: 'rgba(255,59,48,0.3)',
  },
  errorText: {color: '#FF3B30', fontSize: 13},
  btn: {
    backgroundColor: TEAL, borderRadius: 12,
    height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 4,
  },
  btnDisabled: {opacity: 0.5},
  btnText: {fontSize: 16, fontWeight: '600', color: NAVY},
  footer: {textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.28)'},
});
