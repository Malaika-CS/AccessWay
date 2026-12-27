/** Thin wrapper over the browser Web Speech API with feature detection. */
export const voiceSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';

export function speak(text, { rate = 1, onStart, onEnd, onError } = {}) {
  if (!voiceSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new window.SpeechSynthesisUtterance(text);
    u.rate = Math.min(2, Math.max(0.5, rate));
    u.lang = 'en-US';
    u.onstart = () => onStart?.();
    u.onend = () => onEnd?.();
    u.onerror = () => onError?.();
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    onError?.();
    return false;
  }
}

export function stopSpeaking() {
  if (voiceSupported()) window.speechSynthesis.cancel();
}
