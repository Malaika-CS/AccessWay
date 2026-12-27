import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Alert, AppText, Button, Card, Field, Header, Row, Screen } from '../components/ui';
import BrandLogo from '../components/BrandLogo';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import { DEMO_ACCOUNTS } from '../utils/demoStore.js';

export default function LoginScreen({ navigation }) {
  const { colors } = useAccessibility();
  const { signIn } = useAppData();
  const demo = DEMO_ACCOUNTS[0];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (creds) => {
    setBusy(true);
    setError('');
    const r = await signIn(creds || { email, password });
    setBusy(false);
    if (!r.ok) setError(r.error); // on success the navigator switches to the main app automatically
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <BrandLogo />
      <Header title="Sign in" subtitle="Use the demo account below. No Firebase project or real account is needed." onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined} />
      {!!error && <Alert tone="error" title="Could not sign in">{error}</Alert>}
      <Field testID="login-email" label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="name@accessway-uni.edu" error={error ? ' ' : undefined} />
      <Field
        testID="login-password"
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!show}
        right={
          <Pressable onPress={() => setShow((s) => !s)} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={show ? 'eye-off' : 'eye'} size={22} color={colors.muted} />
          </Pressable>
        }
      />
      <Button label={busy ? 'Signing in…' : 'Sign in'} icon="log-in" disabled={busy} onPress={() => submit()} />

      <Card>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Ionicons name="shield-checkmark" size={20} color={colors.teal} />
          <AppText variant="label" weight="bold">Demo account</AppText>
        </View>
        <AppText variant="small" selectable>Email: {demo.email}</AppText>
        <AppText variant="small" selectable>Password: {demo.password}</AppText>
        <Row>
          <Button small variant="secondary" label="Fill in credentials" onPress={() => { setEmail(demo.email); setPassword(demo.password); setError(''); }} />
          <Button small variant="teal" label={`Continue as ${demo.displayName}`} disabled={busy} onPress={() => submit({ email: demo.email, password: demo.password })} />
        </Row>
      </Card>
    </Screen>
  );
}
