import { useCallback, useEffect, useRef, useState } from 'react';
import * as Speech from 'expo-speech';
import { useAppData } from '../context/AppDataContext';

/**
 * Voice guidance via expo-speech. Respects the voice on/off + speed settings and
 * keeps `lastSpoken` so the same text is always visible on screen too.
 */
export function useVoice() {
  const { preferences } = useAppData();
  const [speaking, setSpeaking] = useState(false);
  const [lastSpoken, setLastSpoken] = useState('');
  const mounted = useRef(true);
  const enabled = Boolean(preferences.voiceEnabled);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      Speech.stop();
    };
  }, []);

  const stop = useCallback(() => {
    Speech.stop();
    if (mounted.current) setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text) => {
      setLastSpoken(text);
      if (!enabled) return false;
      try {
        Speech.stop();
        Speech.speak(text, {
          language: 'en-US',
          rate: preferences.speechRate || 1,
          onStart: () => mounted.current && setSpeaking(true),
          onDone: () => mounted.current && setSpeaking(false),
          onStopped: () => mounted.current && setSpeaking(false),
          onError: () => mounted.current && setSpeaking(false),
        });
        return true;
      } catch {
        return false;
      }
    },
    [enabled, preferences.speechRate]
  );

  return { enabled, speaking, lastSpoken, speak, stop };
}
