import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUser } from '@/lib/user';
import { colors, fonts, radius, space } from '@/theme';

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
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.hero}>
          <Text style={styles.brand}>ZEROCOADĂ</Text>
          <Text style={styles.tagline}>Iei ce vrei cel mai repede. Pleci acasă fără să stai la coadă.</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>NUMELE TĂU</Text>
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
            <Text style={styles.buttonText}>{busy ? 'INTRĂM…' : 'INTRĂ'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, padding: space.l, justifyContent: 'space-between' },
  hero: { flex: 1, justifyContent: 'center', gap: space.m },
  brand: { fontFamily: fonts.title, fontSize: 64, letterSpacing: 0.5, color: colors.accent, lineHeight: 72 },
  tagline: { fontFamily: fonts.body, fontSize: 15, color: colors.text, maxWidth: 320, lineHeight: 22 },
  form: { gap: space.s, paddingBottom: space.xl },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.muted, letterSpacing: 0.5 },
  input: {
    height: 52,
    backgroundColor: colors.surface2,
    borderRadius: radius.field,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: space.l,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  inputFocus: { borderColor: colors.accent },
  button: {
    height: 52,
    marginTop: space.s,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOff: { opacity: 0.35 },
  buttonPressed: { opacity: 0.85 },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.5, color: colors.accentText },
});
