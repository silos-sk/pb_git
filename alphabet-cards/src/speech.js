// Read letters and words aloud with the browser's built-in speech synthesis.
const STORAGE_KEY = 'alphabet-sound';

export function speechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getSoundEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(on) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // storage blocked: the setting just won't persist
  }
  if (!on && speechSupported()) window.speechSynthesis.cancel();
}

// force: speak even when sound is switched off (used by the replay buttons).
export function speak(text, { force = false } = {}) {
  if (!text || !speechSupported()) return false;
  if (!force && !getSoundEnabled()) return false;
  window.speechSynthesis.cancel(); // don't queue up behind earlier speech
  const utterance = new window.SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.8;
  utterance.pitch = 1.1;
  window.speechSynthesis.speak(utterance);
  return true;
}
