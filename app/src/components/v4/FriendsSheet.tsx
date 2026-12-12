import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Friend, FriendActivity } from '../../../../shared/types';
import { formatTime } from '@/lib/clock';
import { useFriends } from '@/lib/friends';
import { sendToMap } from '@/lib/map';
import { supabase } from '@/lib/supabase';
import { v4, v4fonts } from '@/theme';

const DOING: Record<FriendActivity, string> = {
  out: 'n-a ajuns încă',
  gate: 'la coadă la poartă',
  stage: 'la scenă',
  queue: 'la coadă',
  walk: 'pe drum',
  food: 'la mâncare',
  bars: 'la bar',
  chill: 'se relaxează',
  left: 'a plecat',
};
const STALE_MIN = 3;
// react-native-web colorează bila comutatorului pornit separat (activeThumbColor nu e în tipurile RN).
const WEB_THUMB = { activeThumbColor: v4.text } as object;

/** Lista Prieteni (din bara de sus a hărții): unde e fiecare, comutatoarele și întâlnirea. Harta desenează restul. */
export function FriendsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { bottom } = useSafeAreaInsets();
  const { friends, meetup, sharing, shown, busy, error, setSharing, setShown, focus, meetWith, cancelMeetup } = useFriends();
  const [names, setNames] = useState<Record<string, string>>({});

  // Numele locurilor (scena, barul) pentru „unde e”; o singură citire.
  useEffect(() => {
    if (!visible || !supabase || Object.keys(names).length) return;
    supabase
      .from('places')
      .select('id,name')
      .then(({ data }) => setNames(Object.fromEntries(((data ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]))));
  }, [visible, names]);

  const here = friends.filter((f) => f.sharing && f.lng != null && f.activity !== 'out' && f.activity !== 'left');
  const where = (f: Friend) => {
    if (!f.sharing) return 'nu își arată locul';
    const place = f.place_id ? names[f.place_id] : null;
    const ago = Math.round((Date.now() - Date.parse(f.updated_at)) / 60_000);
    return [DOING[f.activity] ?? f.activity, place, ago >= STALE_MIN ? `acum ${ago} min` : null].filter(Boolean).join(' · ');
  };
  const pick = () => {
    if (!shown) setShown(true);
    sendToMap('pickMeetup', { active: true });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Închide lista de prieteni" />
      <View style={[styles.sheet, { paddingBottom: Math.max(bottom, 16) + 12 }]}>
        <View style={styles.grabber} />
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Prieteni
          </Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Închide" hitSlop={10} style={styles.x}>
            <Ionicons name="close" size={18} color={v4.text} />
          </Pressable>
        </View>

        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false}>
          {meetup ? (
            <View style={styles.meet} accessibilityLiveRegion="polite">
              <Ionicons name="location" size={20} color={v4.onAccent} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.meetKicker}>VĂ VEDEȚI</Text>
                <Text style={styles.meetText} numberOfLines={2}>
                  {(meetup.place_id && names[meetup.place_id]) || 'Locul ales pe hartă'} · {formatTime(meetup.at)}
                </Text>
              </View>
              <Pressable onPress={cancelMeetup} accessibilityRole="button" accessibilityLabel="Anulează întâlnirea" style={styles.meetBtn}>
                <Text style={styles.meetBtnText}>Anulează</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.list}>
            {friends.length === 0 ? (
              <View style={styles.empty}>
                <ActivityIndicator color={v4.accent} />
                <Text style={styles.muted}>Îți căutăm prietenii…</Text>
              </View>
            ) : (
              friends.map((f, i) => {
                const on = here.includes(f);
                return (
                  <Pressable
                    key={f.user_id}
                    onPress={() => {
                      focus(f.user_id);
                      onClose();
                    }}
                    disabled={!on}
                    accessibilityRole="button"
                    accessibilityLabel={`${f.name}, ${where(f)}${on ? '. Arată pe hartă' : ''}`}
                    style={({ pressed }) => [styles.row, i > 0 && styles.sep, pressed && { opacity: 0.7 }]}>
                    <View style={[styles.avatar, !on && { opacity: 0.45 }]}>
                      <Text style={styles.avatarText}>{f.name.slice(0, 1).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.name, !on && { color: v4.text2 }]} numberOfLines={1}>
                        {f.name}
                      </Text>
                      <Text style={styles.where} numberOfLines={1}>
                        {where(f)}
                      </Text>
                    </View>
                    {on ? <Ionicons name="navigate-circle" size={24} color={v4.accent} /> : null}
                  </Pressable>
                );
              })
            )}
          </View>

          {!meetup && here.length ? (
            <View style={styles.actions}>
              <Pressable onPress={() => meetWith(here.map((f) => f.user_id))} disabled={busy} accessibilityRole="button" style={[styles.btn, busy && { opacity: 0.6 }]}>
                {busy ? <ActivityIndicator color={v4.onAccent} /> : <Text style={styles.btnText}>Ne vedem toți</Text>}
              </Pressable>
              <Pressable onPress={pick} accessibilityRole="button" style={styles.btn2}>
                <Ionicons name="map" size={17} color={v4.text} />
                <Text style={styles.btn2Text}>Aleg locul</Text>
              </Pressable>
            </View>
          ) : null}
          {error ? <Text style={styles.err}>{error}</Text> : null}

          <View style={styles.list}>
            <View style={styles.toggle}>
              <Text style={styles.toggleText}>Arată prietenii pe hartă</Text>
              <Switch value={shown} onValueChange={setShown} trackColor={{ true: v4.accent, false: 'rgba(255,255,255,0.18)' }} thumbColor={v4.text} {...WEB_THUMB} accessibilityLabel="Arată prietenii pe hartă" />
            </View>
            <View style={[styles.toggle, styles.sep]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleText}>Arată-mă prietenilor</Text>
                <Text style={styles.where}>{sharing ? 'Prietenii îți văd locul pe hartă' : 'Prietenii nu te văd'}</Text>
              </View>
              <Switch value={sharing} onValueChange={setSharing} trackColor={{ true: v4.accent, false: 'rgba(255,255,255,0.18)' }} thumbColor={v4.text} {...WEB_THUMB} accessibilityLabel="Arată-mă prietenilor" />
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(4,3,14,0.55)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '86%', width: '100%', maxWidth: 560, alignSelf: 'center', backgroundColor: v4.ink, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderWidth: 1, borderColor: v4.glassEdge, paddingHorizontal: 16, paddingTop: 10 },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)', marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontFamily: v4fonts.display, fontSize: 32, lineHeight: 36, letterSpacing: -1.2, color: v4.text },
  x: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  meet: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, padding: 14, backgroundColor: v4.accent },
  meetKicker: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.6, color: v4.onAccent, opacity: 0.7 },
  meetText: { fontFamily: v4fonts.display, fontSize: 19, lineHeight: 23, color: v4.onAccent },
  meetBtn: { height: 38, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(20,15,51,0.12)' },
  meetBtnText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.onAccent },
  list: { borderRadius: 24, backgroundColor: v4.glass, borderWidth: 1, borderColor: v4.glassEdge },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 60 },
  sep: { borderTopWidth: 1, borderTopColor: v4.glassEdge },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: v4.softBg, borderWidth: 1, borderColor: v4.softEdge },
  avatarText: { fontFamily: v4fonts.display, fontSize: 17, color: v4.soft },
  name: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.text },
  where: { fontFamily: v4fonts.body, fontSize: 13, color: v4.text2, marginTop: 2 },
  empty: { alignItems: 'center', gap: 8, padding: 20 },
  muted: { fontFamily: v4fonts.body, fontSize: 14, color: v4.text2 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, height: 50, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: v4.accent },
  btnText: { fontFamily: v4fonts.bold, fontSize: 16, color: v4.onAccent },
  btn2: { height: 50, paddingHorizontal: 18, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: v4.glass, borderWidth: 1, borderColor: v4.glassEdge },
  btn2Text: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.text },
  err: { fontFamily: v4fonts.medium, fontSize: 14, color: v4.bad },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 14, minHeight: 56, paddingVertical: 8 },
  toggleText: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.text },
});
