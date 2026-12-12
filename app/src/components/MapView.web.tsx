import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { MAP_ORIGIN, MAP_URL, attachMap, receiveFromMap } from '@/lib/map';
import { colors } from '@/theme';

/** Web: iframe cu MAP_URL?mode=user. */
export function MapView() {
  const frame = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (MAP_ORIGIN && e.origin !== MAP_ORIGIN) return;
      receiveFromMap(e.data);
    };
    window.addEventListener('message', onMessage);
    attachMap((msg) => frame.current?.contentWindow?.postMessage(msg, MAP_ORIGIN || '*'));
    return () => {
      window.removeEventListener('message', onMessage);
      attachMap(null);
    };
  }, []);

  return (
    <View style={styles.wrap}>
      {/* Vizibil de la început: Chrome nu desenează iframe-uri ascunse de pe alt domeniu, deci ready n-ar veni. */}
      <iframe
        ref={frame}
        src={`${MAP_URL}/?mode=user`}
        title="Harta festivalului"
        allow="geolocation"
        style={{ position: 'absolute', inset: 0, border: 0, width: '100%', height: '100%', background: colors.bg }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { flex: 1, position: 'relative', backgroundColor: colors.bg } });
