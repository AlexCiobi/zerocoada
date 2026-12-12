import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/v4/Backdrop';
import { Mark } from '@/components/v4/Mark';
import { useUser } from '@/lib/user';
import { colors, fonts, radius, space } from '@/theme';

const PHOTO = require('../../assets/images/crowd-confetti.jpg');

export default function Intrare() {
  const { signIn } = useUser();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const ok = name.trim().length >= 2 && !busy;

  async function submit() {
    if (!ok) return;
    setBusy(true);
    try {
      await signIn(name);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Backdrop source={PHOTO} />
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.logo} accessibilityRole="image" accessibilityLabel="ZeroCoadă">
          <Mark size={24} color={colors.accentText} />
        </View>
        <View style={styles.hero}>
          <Text style={styles.meta}>
            10–11 IULIE <Text style={{ color: colors.accent }}>/</Text> COSTINEȘTI
          </Text>
          <Text style={styles.brand}>Iei ce vrei.</Text>
          <Text style={[styles.brand, { color: colors.accent }]}>Fără coadă.</Text>
        </View>

        <View style={styles.form}>
          
          <TextInput
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onSubmitEditing={submit}
            placeholder="Cum te strigă prietenii"
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={30}
            returnKeyType="go"
            style={[styles.input, focused && styles.inputFocus]}
            accessibilityLabel="Numele tău"
          />
          <Pressable
            onPress={submit}
            disabled={!ok}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, !ok && styles.buttonOff, pressed && ok && styles.buttonPressed]}>
            <Text style={[styles.buttonText, !ok && styles.buttonTextOff]}>{busy ? 'Intrăm…' : 'Intră în festival'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  wrap: { flex: 1, width: '100%', maxWidth: 480, padding: 12, justifyContent: 'space-between' },
  logo: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  hero: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 8, paddingBottom: 28 },
  meta: { fontFamily: fonts.bodyBold, fontSize: 13, letterSpacing: 0.8, color: colors.text, marginBottom: 10 },
  brand: { fontFamily: fonts.title, fontSize: 60, letterSpacing: -2.7, lineHeight: 62, color: colors.text },
  form: { gap: space.s, paddingBottom: 22 },
  input: {
    height: 54,
    backgroundColor: 'rgba(18,20,18,0.56)',
    borderRadius: 27,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 22,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  // pe web conturul browserului acoperea marginea verde
  inputFocus: { borderColor: colors.accent, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  button: {
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  // fără nume: sticlă stinsă, nu verde pe jumătate; se aprinde când poți intra
  buttonOff: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: colors.line, shadowOpacity: 0 },
  buttonPressed: { transform: [{ scale: 0.96 }] },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.accentText },
  buttonTextOff: { color: colors.muted },
});
