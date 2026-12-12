import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AcasaKind, AcasaResponse, Card, ChatResponse, Optiune } from '../../../../shared/types';
import { PrimaryButton } from '@/components/PrimaryButton';
import { ResultCard } from '@/components/ResultCard';
import { Backdrop } from '@/components/v4/Backdrop';
import { Glass } from '@/components/v4/Glass';
import { Mark } from '@/components/v4/Mark';
import { TopBar } from '@/components/v4/TopBar';
import { fetchAcasa } from '@/lib/acasa';
import { useChatSheet } from '@/lib/chatSheet';
import { useClock } from '@/lib/clock';
import { useHeaderBottom, useTabBarSpace } from '@/lib/layout';
import { usePosition } from '@/lib/position';
import { useRoute } from '@/lib/route';
import { useUser } from '@/lib/user';
import { v4, v4fonts } from '@/theme';

const PHOTO = require('../../../assets/images/crowd-stage.jpg');
const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
const REFRESH_MS = 20_000;

type IconName = ComponentProps<typeof Ionicons>['name'];
const NEED_ICON: Record<AcasaKind, IconName> = { drink: 'beer', food: 'pizza', wc: 'male-female', water: 'water' };
const NEED_Q: Record<AcasaKind, string> = { drink: 'ceva de băut', food: 'ceva de mâncare', wc: 'unde e toaleta', water: 'apă gratuită' };
const HINTS: { icon: IconName; text: string }[] = [
  { icon: 'beer', text: 'O bere' },
  { icon: 'male-female', text: 'Toaletă liberă' },
  { icon: 'train', text: 'Cum ajung acasă' },
  { icon: 'musical-notes', text: 'Plan pentru diseară' },
];
const SOURCE: Record<string, string> = { rapid: 'INSTANT', cache: 'INSTANT', filtru: 'INSTANT', qwen: 'AI', claude: 'AI', salvat: 'OFFLINE' };

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' });
const stageName = (id: string) => (id === 'stage-main' ? 'Scena mare' : id === 'stage-2' ? 'Scena 2' : 'Scena');

type Answer =
  | { s: 'loading'; q: string }
  | { s: 'done'; q: string; reply: string; cards: Card[]; source?: string; secs: number }
  | { s: 'error'; q: string; message: string };

export default function AcumTab() {
  const { user } = useUser();
  const position = usePosition();
  const { startRoute, starting } = useRoute();
  const chat = useChatSheet();
  const { top } = useSafeAreaInsets();
  const tabSpace = useTabBarSpace();
  const headerBottom = useHeaderBottom();

  const [data, setData] = useState<AcasaResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const askId = useRef(0);

  // /api/acasa la fiecare 20 s și imediat ce se schimbă poziția.
  const positionRef = useRef(position);
  positionRef.current = position;
  const load = useCallback(async () => {
    const pos = positionRef.current;
    if (!pos) return;
    try {
      setData(await fetchAcasa(pos));
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e)); // păstrăm ultimele date bune, dacă există
    }
  }, []);
  useEffect(() => {
    if (!position) return;
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [position?.lng, position?.lat, load]); // eslint-disable-line react-hooks/exhaustive-deps


  const ask = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || !user || !position) return;
      setQ(question);
      const id = ++askId.current;
      const t0 = Date.now();
      setAnswer({ s: 'loading', q: question });
      try {
        const res = await fetch(`${API_URL}/api/chat`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ messages: [{ role: 'user', content: question }], user_id: user.id, position }),
        });
        if (!res.ok) throw new Error(`/api/chat: HTTP ${res.status}`);
        const d = (await res.json()) as ChatResponse;
        if (id === askId.current)
          setAnswer({ s: 'done', q: question, reply: d.reply ?? '', cards: d.cards ?? [], source: d.source, secs: (Date.now() - t0) / 1000 });
      } catch (e) {
        if (id === askId.current) setAnswer({ s: 'error', q: question, message: e instanceof Error ? e.message : String(e) });
      }
    },
    [user, position],
  );

  const continueInChat = () => {
    if (answer?.s !== 'done') return;
    chat.open([
      { role: 'user', content: answer.q },
      { role: 'assistant', content: answer.reply, cards: answer.cards },
    ]);
  };

  const set = data ? (data.live ?? data.next) : null;
  const placeCards = answer?.s === 'done' ? answer.cards.filter((c): c is Extract<Card, { type: 'place' }> => c.type === 'place').slice(0, 2) : [];

  return (
    <View style={styles.screen}>
      <Backdrop source={PHOTO} />
      <TopBar right="clock" />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: headerBottom + 28, paddingBottom: tabSpace + 84 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        {/* ---- artistul de acum ---- */}
        <View>
          <View style={styles.metaRow}>
            <LiveDot />
            <Text style={[styles.meta, { color: v4.accent }]}>{set ? stageName(set.stage_id).toUpperCase() : 'SCENELE'}</Text>
            <Text style={styles.slash}>/</Text>
            <Text style={styles.meta}>
              {!data ? '…' : data.live ? 'CÂNTĂ ACUM' : data.next ? `URCĂ LA ${hhmm(data.next.starts_at)}` : 'PROGRAM'}
            </Text>
          </View>
          {!position ? (
            <StateLine text="Se încarcă poziția…" />
          ) : !data && !loadError ? (
            <StateLine text="Aflăm ce se întâmplă acum…" />
          ) : !data && loadError ? (
            <Glass style={styles.stateBox}>
              <Text style={styles.stateTitle}>Nu am putut încărca festivalul</Text>
              <Text style={styles.muted}>Verifică internetul. Reîncercăm singuri la 20 de secunde.</Text>
              <PrimaryButton label="Încearcă acum" onPress={load} variant="secondary" />
            </Glass>
          ) : (
            <>
              <Text style={styles.h1} accessibilityRole="header">
                {set ? (
                  set.artist
                ) : (
                  <>
                    {/* API-ul nu trimite nici set acum, nici următorul: spunem doar ce știm. */}
                    Niciun concert{'\n'}
                    <Text style={{ color: v4.accent }}>acum.</Text>
                  </>
                )}
              </Text>
              {data ? <SetBar data={data} /> : null}
            </>
          )}
        </View>

        {/* ---- întrebarea rapidă ---- */}
        <Glass style={styles.ask}>
          <Ionicons name="search" size={19} color={v4.text} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => ask(q)}
            placeholder="Ce vrei? bere, toaletă, gara…"
            placeholderTextColor={v4.text3}
            returnKeyType="search"
            style={styles.askInput}
            accessibilityLabel="Întreabă ce vrei"
          />
          <Pressable onPress={() => ask(q)} accessibilityRole="button" accessibilityLabel="Trimite întrebarea" style={styles.askGo} disabled={!position}>
            <Ionicons name="arrow-forward" size={21} color={v4.onAccent} />
          </Pressable>
        </Glass>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hintsBleed} contentContainerStyle={styles.hints}>
          {HINTS.map((h) => (
            <Pressable key={h.text} onPress={() => ask(h.text)} accessibilityRole="button">
              <Glass style={styles.chip}>
                <Ionicons name={h.icon} size={16} color={v4.accent} />
                <Text style={styles.chipText}>{h.text}</Text>
              </Glass>
            </Pressable>
          ))}
        </ScrollView>

        {answer ? (
          <View style={styles.answer} accessibilityLiveRegion="polite">
            {answer.s === 'loading' ? (
              <Glass style={[styles.stateBox, { minHeight: 140, justifyContent: 'center' }]}>
                <ActivityIndicator color={v4.accent} />
                <Text style={styles.muted}>Mă uit la cozi…</Text>
              </Glass>
            ) : answer.s === 'error' ? (
              <Glass style={styles.stateBox}>
                <Text style={styles.stateTitle}>Nu am primit răspuns</Text>
                <Text style={styles.muted}>Verifică internetul și încearcă din nou.</Text>
                <PrimaryButton label="Încearcă din nou" onPress={() => ask(answer.q)} />
              </Glass>
            ) : (
              <>
                <Text style={styles.reply}>{answer.reply}</Text>
                <Text style={styles.replyMeta}>
                  {SOURCE[answer.source ?? ''] ?? 'RĂSPUNS'} · {answer.secs.toFixed(1)} S
                </Text>
                <View style={{ gap: 10 }}>
                  {placeCards.map((c, i) => (
                    <ResultCard key={c.option.place_id + i} option={c.option} index={i} first={i === 0} compact onGo={startRoute} busy={starting === c.option.place_id} disabled={starting !== null} />
                  ))}
                </View>
                <Pressable onPress={continueInChat} accessibilityRole="button" style={styles.more}>
                  <Ionicons name="chatbubble-ellipses" size={18} color={v4.accent} />
                  <Text style={styles.moreText}>Continuă în chat</Text>
                </Pressable>
              </>
            )}
          </View>
        ) : null}

        {/* ---- sfatul ---- */}
        {data?.tip ? (
          <Glass style={styles.tip} edge="rgba(0,224,90,0.5)">
            <View style={styles.tipTint} pointerEvents="none" />
            <View style={styles.tag}>
              <Mark size={15} color={v4.accent} />
              <Text style={styles.tagText}>SFAT PENTRU ACUM</Text>
            </View>
            <Text style={styles.tipTitle}>{data.tip.title}</Text>
            <Text style={styles.tipBody}>{data.tip.body}</Text>
            {data.tip.kind ? <PrimaryButton label="Arată-mi unde" onPress={() => ask(NEED_Q[data.tip!.kind!])} style={{ alignSelf: 'flex-start' }} /> : null}
          </Glass>
        ) : null}

        {/* ---- pulsul festivalului ---- */}
        {data ? (
          <Glass style={styles.pulse}>
            <View style={styles.pulseTop}>
              <Text style={styles.small}>FESTIVALUL ACUM</Text>
              <Text style={styles.pulseLabel}>{data.pulse.label}</Text>
            </View>
            <Equalizer level={data.pulse.level} />
            <View style={styles.setmeta}>
              <Text style={styles.setmetaText}>
                {data.pulse.trend === 'up' ? '↑ crește în 15 min' : data.pulse.trend === 'down' ? '↓ scade în 15 min' : 'stabil în următoarele 15 min'}
              </Text>
              <Text style={styles.setmetaText}>media cozilor</Text>
            </View>
          </Glass>
        ) : null}

        {/* ---- cel mai rapid acum ---- */}
        {data ? (
          <>
            <Text style={styles.sect}>Cel mai rapid acum</Text>
            <View style={styles.need}>
              {data.quick.map((x) => {
                const o: Optiune | null = x.option;
                const rising = x.wait_in_15 != null && o && x.wait_in_15 - o.queue_min >= 3;
                return (
                  <Pressable
                    key={x.kind}
                    onPress={() => o && startRoute(o)}
                    disabled={!o || starting !== null}
                    accessibilityRole="button"
                    accessibilityLabel={o ? `${x.label}: ${o.name}, ${Math.round(o.total_min)} minute. Du-mă acolo.` : `${x.label}: indisponibil acum`}
                    style={({ pressed }) => [styles.qWrap, pressed && { transform: [{ scale: 0.96 }] }]}>
                    <Glass style={styles.q}>
                      <Ionicons name={NEED_ICON[x.kind]} size={20} color={v4.accent} />
                      <View>
                        <View style={styles.qMinRow}>
                          <Text style={styles.qMin}>{o ? Math.round(o.total_min) : '–'}</Text>
                          <Text style={styles.qUnit}>MIN</Text>
                        </View>
                        <Text style={styles.qLabel} numberOfLines={1}>
                          {x.label}
                          {o ? ` · ${o.name}` : ' · indisponibil'}
                        </Text>
                        {rising ? <Text style={styles.qRise}>COADA URCĂ LA {x.wait_in_15} MIN</Text> : null}
                      </View>
                    </Glass>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        <PrimaryButton label="Toate produsele și locurile" icon="grid" variant="secondary" onPress={() => router.navigate('/cauta')} style={{ marginTop: 12 }} />

        {/* ---- ultima navetă ---- */}
        {data?.last_ride ? <LastRide data={data} departs={data.last_ride.departs_at} /> : null}

        {loadError && data ? <Text style={styles.stale}>Nu am putut actualiza acum. Datele sunt de la {hhmm(data.now)}.</Text> : null}
      </ScrollView>
    </View>
  );
}

/** Ora pentru bara setului și numărători: ceasul din sim_state dacă e live, altfel ora trimisă de API. Tic-ul de 1 s re-randează doar cei care o folosesc. */
function useNowMs(data: AcasaResponse): number {
  const clock = useClock();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return new Date(clock.live ? clock.simTime : (data.now ?? clock.simTime)).getTime();
}

function LastRide({ data, departs }: { data: AcasaResponse; departs: string }) {
  const nowMs = useNowMs(data);
  const ms = new Date(departs).getTime() - nowMs;
  if (ms <= 0) return null;
  return (
    <View style={styles.count} accessible accessibilityLabel={`Ultima navetă spre gară pleacă la ${hhmm(departs)}`}>
      <Ionicons name="bus" size={17} color={v4.soft} />
      <Text style={styles.countLabel} numberOfLines={1}>
        ULTIMA NAVETĂ SPRE GARĂ
      </Text>
      <Countdown ms={ms} />
    </View>
  );
}

function SetBar({ data }: { data: AcasaResponse }) {
  const nowMs = useNowMs(data);
  let pct = 0;
  let left = '';
  if (data.live) {
    const t0 = new Date(data.live.starts_at).getTime();
    const t1 = new Date(data.live.ends_at).getTime();
    pct = Math.max(0, Math.min(100, ((nowMs - t0) / (t1 - t0)) * 100));
    left = `încă ${Math.max(0, Math.ceil((t1 - nowMs) / 60000))} min`;
  } else if (data.next) {
    left = `în ${Math.max(0, Math.ceil((new Date(data.next.starts_at).getTime() - nowMs) / 60000))} min`;
  }
  return (
    <>
      <View style={styles.setbar} accessible accessibilityLabel={data.live ? `Setul e la ${Math.round(pct)} la sută, ${left}` : left}>
        <View style={[styles.setbarFill, { width: `${pct}%` }]} />
      </View>
      <View style={styles.setmeta}>
        <Text style={styles.setmetaText}>{left}</Text>
        {data.live && data.next ? (
          <Text style={styles.setmetaText} numberOfLines={1}>
            Urmează <Text style={{ color: v4.text }}>{data.next.artist}</Text> · {hhmm(data.next.starts_at)}
          </Text>
        ) : null}
      </View>
    </>
  );
}

function LiveDot() {
  const a = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 0.25, duration: 700, useNativeDriver: true }), Animated.timing(a, { toValue: 1, duration: 700, useNativeDriver: true })]));
    l.start();
    return () => l.stop();
  }, [a]);
  return <Animated.View style={[styles.liveDot, { opacity: a }]} />;
}

/** „Festivalul acum”: egalizator; înălțimea barelor = cât de plin e, viteza crește cu nivelul. */
const Equalizer = memo(function Equalizer({ level }: { level: number }) {
  const waves = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const dur = Math.round((1.6 - Math.min(1, Math.max(0, level))) * 1000);
    const loops = waves.map((w, i) =>
      Animated.loop(Animated.sequence([Animated.timing(w, { toValue: 1, duration: dur + i * 130, useNativeDriver: true }), Animated.timing(w, { toValue: 0, duration: dur + i * 130, useNativeDriver: true })])),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [level, waves]);
  return (
    <View style={styles.eq} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 28 }, (_, i) => {
        const h = 0.18 + level * 0.82 * (0.55 + 0.45 * Math.sin(i * 1.7) ** 2);
        return (
          <View key={i} style={styles.eqCol}>
            <Animated.View
              style={[styles.eqBar, { height: `${Math.round(h * 100)}%`, transform: [{ scaleY: waves[i % 4].interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }] }]}
            />
          </View>
        );
      })}
    </View>
  );
});

function Countdown({ ms }: { ms: number }) {
  const t = Math.max(0, ms);
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor((t % 3_600_000) / 60_000);
  const s = Math.floor((t % 60_000) / 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    <View style={styles.dg}>
      {h > 0 ? (
        <Text style={styles.dgNum}>
          {h}
          <Text style={styles.dgUnit}>H</Text>
        </Text>
      ) : null}
      <Text style={styles.dgNum}>
        {p(m)}
        <Text style={styles.dgUnit}>M</Text>
      </Text>
      <Text style={styles.dgNum}>
        {p(s)}
        <Text style={styles.dgUnit}>S</Text>
      </Text>
    </View>
  );
}

function StateLine({ text }: { text: string }) {
  return (
    <View style={styles.stateLine}>
      <ActivityIndicator color={v4.accent} />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v4.ink },
  scroll: { paddingHorizontal: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: v4.accent },
  meta: { fontFamily: v4fonts.bold, fontSize: 13, letterSpacing: 0.5, color: v4.text },
  slash: { fontFamily: v4fonts.bold, fontSize: 13, color: v4.accent },
  h1: { fontFamily: v4fonts.display, fontSize: 50, lineHeight: 55, letterSpacing: -2.25, color: v4.text },
  setbar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 16, overflow: 'hidden' },
  setbarFill: { height: '100%', borderRadius: 3, backgroundColor: v4.accent },
  setmeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  setmetaText: { fontFamily: v4fonts.medium, fontSize: 13, color: v4.text2, flexShrink: 1 },
  ask: { marginTop: 22, height: 58, borderRadius: 999, paddingLeft: 20, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 10 },
  askInput: { flex: 1, minWidth: 0, height: '100%', fontFamily: v4fonts.body, fontSize: 16, color: v4.text, outlineStyle: 'none' } as never,
  askGo: { width: 46, height: 46, borderRadius: 23, backgroundColor: v4.accent, alignItems: 'center', justifyContent: 'center' },
  // rândul curge până la marginea ecranului, nu se taie în marginea conținutului
  hintsBleed: { marginHorizontal: -16 },
  hints: { gap: 6, paddingTop: 10, paddingHorizontal: 16 },
  chip: { height: 38, borderRadius: 999, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 7 },
  chipText: { fontFamily: v4fonts.bold, fontSize: 14, color: v4.text },
  answer: { marginTop: 14 },
  reply: { fontFamily: v4fonts.body, fontSize: 17, lineHeight: 24, color: v4.text, paddingHorizontal: 4 },
  replyMeta: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.5, color: v4.text3, paddingHorizontal: 4, marginTop: 6, marginBottom: 12 },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, marginTop: 6 },
  moreText: { fontFamily: v4fonts.bold, fontSize: 15, color: v4.accent },
  tip: { borderRadius: 28, padding: 18, marginTop: 12 },
  tipTint: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%', backgroundColor: 'rgba(0,224,90,0.10)' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  tagText: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.accent },
  tipTitle: { fontFamily: v4fonts.display, fontSize: 26, lineHeight: 29, letterSpacing: -0.9, color: v4.text },
  tipBody: { fontFamily: v4fonts.body, fontSize: 15, lineHeight: 21, color: v4.text2, marginTop: 8, marginBottom: 14 },
  pulse: { borderRadius: 28, paddingVertical: 16, paddingHorizontal: 18, marginTop: 12 },
  pulseTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  small: { fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.text2 },
  pulseLabel: { fontFamily: v4fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -1.1, color: v4.text },
  eq: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 46, marginTop: 12 },
  eqCol: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  eqBar: { borderRadius: 2, backgroundColor: v4.accent, opacity: 0.85, transformOrigin: 'bottom' } as never,
  sect: { fontFamily: v4fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: v4.text, marginTop: 28, marginBottom: 12, marginHorizontal: 4 },
  need: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  qWrap: { width: '48.5%', flexGrow: 1 },
  q: { minHeight: 118, borderRadius: 22, padding: 12, justifyContent: 'space-between' },
  qMinRow: { flexDirection: 'row', alignItems: 'flex-end' },
  qMin: { fontFamily: v4fonts.display, fontSize: 38, lineHeight: 38, letterSpacing: -1.9, color: v4.text, paddingRight: 3 },
  qUnit: { fontFamily: v4fonts.bold, fontSize: 12, color: v4.text2, marginBottom: 4 },
  qLabel: { fontFamily: v4fonts.medium, fontSize: 12, color: v4.text2, marginTop: 4 },
  qRise: { fontFamily: v4fonts.bold, fontSize: 11, letterSpacing: 0.3, color: v4.text3, marginTop: 2 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16, borderRadius: 999, marginTop: 12, backgroundColor: v4.softBg, borderWidth: 1, borderColor: v4.softEdge },
  countLabel: { flex: 1, fontFamily: v4fonts.bold, fontSize: 12, letterSpacing: 0.6, color: v4.soft },
  dg: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  dgNum: { fontFamily: v4fonts.display, fontSize: 22, letterSpacing: -0.9, color: v4.soft, fontVariant: ['tabular-nums'] },
  dgUnit: { fontFamily: v4fonts.bold, fontSize: 10, letterSpacing: 0 },
  stateLine: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 18 },
  stateBox: { borderRadius: 28, padding: 20, gap: 10, alignItems: 'center' },
  stateTitle: { fontFamily: v4fonts.display, fontSize: 22, color: v4.text, textAlign: 'center' },
  muted: { fontFamily: v4fonts.body, fontSize: 15, color: v4.text2, textAlign: 'center' },
  stale: { fontFamily: v4fonts.body, fontSize: 12, color: v4.text3, textAlign: 'center', marginTop: 12 },
});
