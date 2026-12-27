import { useCallback, useEffect, useState } from 'react';
import { useAppData } from '../context/AppDataContext.jsx';
import { speak as rawSpeak, stopSpeaking, voiceSupported } from '../utils/voice.js';

/**
 * Voice guidance for the current user. Respects the voice on/off and speech-rate
 * settings, and mirrors the spoken text into `lastSpoken` so it can be shown in
 * an aria-live region (screen-reader users and users who cannot hear audio).
 */
export function useVoice() {
  const { preferences } = useAppData();
  const [speaking, setSpeaking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState('');
  const supported = voiceSupported();
  const enabled = Boolean(preferences.voiceEnabled);

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text) => {
      setLastSpoken(text);
      if (!enabled || !supported) return false;
      return rawSpeak(text, {
        rate: preferences.speechRate,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    },
    [enabled, supported, preferences.speechRate]
  );

  useEffect(() => () => stopSpeaking(), []);

  return { supported, enabled, speaking, lastSpoken, speak, stop };
}
