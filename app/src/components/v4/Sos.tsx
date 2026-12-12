import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { Glass } from '@/components/v4/Glass';
import { fastest } from '@/lib/api';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { sendSos, type SosKind } from '@/lib/sos';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
const KINDS: { kind: SosKind; title: string; hint: string; icon: IconName }[] = [
  { kind: 'medical', title: 'Am nevoie de medic', hint: 'Echipa medicală vine la tine. Te ghidăm și spre punctul medical.', icon: 'medkit' },
  { kind: 'lost', title: 'M-am pierdut', hint: 'De prieteni sau nu știi unde ești. Echipa vine la tine.', icon: 'help-buoy' },
  { kind: 'other', title: 'Altă urgență', hint: 'Agresiune, accident, ceva periculos.', icon: 'alert-circle' },
];

type Step = { s: 'choose' } | { s: 'confirm'; kind: SosKind } | { s: 'sending'; kind: SosKind } | { s: 'sent'; kind: SosKind; routed: boolean } | { s: 'error'; kind: SosKind; message: string };

/** Butonul SOS de pe Hartă. Stă în stânga sus, sub simbol sau sub banda de traseu (mereu vizibil). */
export function SosButton() {
  const [open, setOpen] = useState(false);
  const { active } = useRoute();
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="SOS, cere ajutor de urgență"
        style={[styles.fab, { top: active ? 88 : 64 }]}>
        <Text style={styles.fabText}>SOS</Text>
      </Pressable>
      <SosSheet visible={open} onClose={() => setOpen(false)} />
    </>
  );
}

function SosSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute } = useRoute();
  const { bottom } = useSafeAreaInsets();
  const [step, setStep] = useState<Step>({ s: 'choose' });
  const sending = useRef(false);
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    if (step.s !== 'sending') setStep({ s: 'choose' });
    rise.setValue(0);
    Animated.spring(rise, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const send = async (kind: SosKind) => {
    if (sending.current) return; // a doua apăsare nu trimite încă un SOS
    sending.current = true;
    setStep({ s: 'sending', kind });
    try {
      await sendSos(user?.id ?? null, position, kind);
      let routed = false;
      if (kind === 'medical' && user && position) {
        try {
          const [medic] = await fastest({ user_id: user.id, position, place_type: 'medical' });
          if (medic) {
            await startRoute(medic);
            routed = true;
          }
        } catch (e) {
          console.warn('traseu medical:', e instanceof Error ? e.message : e);
        }
      }
      setStep({ s: 'sent', kind, routed });
    } catch (e) {
      setStep({ s: 'error', kind, message: e instanceof Error ? e.message : String(e) });
    } finally {
      sending.current = false;
    }
  };

  const close = () => {
    if (step.s === 'sending') return; // nu închidem cât trimitem
    onClose();
  };

  const chosen = 'kind' in step ? KINDS.find((k) => k.kind === step.kind)! : null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Închide" accessibilityRole="button" />
      <Animated.View
        style={[styles.sheetWrap, { paddingBottom: bottom + 16, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [300, 0] }) }] }]}
        accessibilityViewIsModal>
        <Glass style={styles.sheet} edge="rgba(255,59,48,0.35)">
          <View style={styles.head}>
            <Text style={styles.kicker}>SOS</Text>
            {step.s !== 'sending' ? (
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Închide" hitSlop={10} style={styles.close}>
                <Ionicons name="close" size={20} color={v4.text} />
              </Pressable>
            ) : null}
          </View>

          {step.s === 'choose' ? (
            <>
              <Text style={styles.h}>
                De ce ai{'\n'}
                <Text style={{ color: v4.bad }}>nevoie?</Text>
              </Text>
              <View style={{ gap: 8, marginTop: 14 }}>
                {KINDS.map((k) => (
                  <Pressable key={k.kind} onPress={() => setStep({ s: 'confirm', kind: k.kind })} accessibilityRole="button" accessibilityLabel={`${k.title}. ${k.hint}`}>
                    {({ pressed }) => (
                      <View style={[styles.option, pressed && { borderColor: v4.bad }]}>
                        <View style={styles.optIcon}>
                          <Ionicons name={k.icon} size={22} color={v4.bad} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.optTitle}>{k.title}</Text>
                          <Text style={styles.optHint}>{k.hint}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={v4.text3} />
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {step.s === 'confirm' && chosen ? (
            <>
              <Text style={styles.h}>{chosen.title}</Text>
              <Text style={styles.p}>
                Trimitem echipei festivalului {position ? 'locul unde ești acum' : 'cererea (poziția nu e încă disponibilă)'}. Rămâi pe loc dacă poți.
              </Text>
              <View style={{ gap: 8, marginTop: 18 }}>
                <Pressable onPress={() => send(chosen.kind)} accessibilityRole="button" accessibilityLabel={`Trimite SOS: ${chosen.title}`} style={styles.danger}>
                  <Ionicons name="alert" size={20} color="#FFFFFF" />
                  <Text style={styles.dangerText}>Trimite SOS</Text>
                </Pressable>
                <PrimaryButton label="Înapoi" variant="secondary" onPress={() => setStep({ s: 'choose' })} />
              </View>
            </>
          ) : null}

          {step.s === 'sending' ? (
            <View style={styles.center}>
              <ActivityIndicator color={v4.bad} size="large" />
              <Text style={styles.p}>Trimitem cererea…</Text>
            </View>
          ) : null}

          {step.s === 'sent' && chosen ? (
            <View style={styles.center}>
              <Ionicons name="checkmark-circle" size={44} color={v4.ok} />
              <Text style={[styles.h, { textAlign: 'center' }]}>Cererea a fost trimisă</Text>
              <Text style={[styles.p, { textAlign: 'center' }]}>
                {step.kind === 'medical'
                  ? step.routed
                    ? 'Vin spre tine. Pe hartă ai și drumul spre punctul medical.'
                    : 'Vin spre tine. Nu am putut desena drumul spre punctul medical, rămâi pe loc.'
                  : 'Vin spre tine. Rămâi pe loc dacă poți.'}
              </Text>
              <PrimaryButton label={step.kind === 'medical' && step.routed ? 'Vezi drumul' : 'Gata'} onPress={onClose} style={{ alignSelf: 'stretch', marginTop: 8 }} />
            </View>
          ) : null}

          {step.s === 'error' && chosen ? (
            <View style={styles.center}>
              <Ionicons name="cloud-offline" size={40} color={v4.bad} />
              <Text style={[styles.h, { textAlign: 'center' }]}>Nu am putut trimite</Text>
              <Text style={[styles.p, { textAlign: 'center' }]}>Încearcă din nou sau sună la 112.</Text>
              <Text style={styles.err} numberOfLines={2}>{step.message}</Text>
              <Pressable onPress={() => send(chosen.kind)} accessibilityRole="button" style={[styles.danger, { alignSelf: 'stretch' }]}>
                <Ionicons name="refresh" size={20} color="#FFFFFF" />
                <Text style={styles.dangerText}>Încearcă din nou</Text>
              </Pressable>
            </View>
          ) : null}

          {step.s !== 'sending' && step.s !== 'sent' ? (
            <Pressable onPress={() => Linking.openURL('tel:112')} accessibilityRole="link" accessibilityLabel="Sună la 112" style={styles.call}>
              <Ionicons name="call" size={16} color={v4.text2} />
              <Text style={styles.callText}>Pericol imediat? Sună la 112</Text>
            </Pressable>
          ) : null}
        </Glass>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    left: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    // sticlă cu text roșu, ca restul butoanelor de pe hartă; roșul rămâne semnalul de urgență
    backgroundColor: 'rgba(18,20,18,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,122,110,0.6)',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  fabText: { fontFamily: v4fonts.display, fontSize: 15, letterSpacing: -0.3, color: v4.bad},
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(2,3,2,0.6)' },
  sheetWrap: { position: 'absolute', left: 8, right: 8, bottom: 0 },
  sheet: { borderRadius: 32, padding: 20 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  kicker: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.6, color: v4.bad },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' },
  h: { fontFamily: v4fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -1.3, color: v4.text },
  p: { fontFamily: v4fonts.body, fontSize: 16, lineHeight: 23, color: v4.text2, marginTop: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: v4.glassEdge, backgroundColor: 'rgba(255,255,255,0.05)' },
  optIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,59,48,0.14)' },
  optTitle: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text },
  optHint: { fontFamily: v4fonts.body, fontSize: 13, lineHeight: 18, color: v4.text2, marginTop: 2 },
  danger: { height: 56, borderRadius: 999, backgroundColor: v4.bad, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  dangerText: { fontFamily: v4fonts.bold, fontSize: 17, color: '#FFFFFF' },
  center: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  err: { fontFamily: v4fonts.body, fontSize: 11, color: v4.text3, textAlign: 'center', marginBottom: 6 },
  call: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, minHeight: 44 },
  callText: { fontFamily: v4fonts.medium, fontSize: 14, color: v4.text2, textDecorationLine: 'underline' },
});
