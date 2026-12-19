import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { speak, speechSupported, getSoundEnabled, setSoundEnabled } from './speech';

function installSpeech() {
  const synth = { speak: vi.fn(), cancel: vi.fn() };
  window.speechSynthesis = synth;
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  return synth;
}

describe('speech', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    delete window.speechSynthesis;
    delete window.SpeechSynthesisUtterance;
  });

  it('does nothing when the browser has no speech support', () => {
    expect(speechSupported()).toBe(false);
    expect(speak('bear')).toBe(false);
  });

  it('speaks slowly in English and cancels earlier speech first', () => {
    const synth = installSpeech();
    expect(speak('bear')).toBe(true);
    expect(synth.cancel).toHaveBeenCalled();
    const utterance = synth.speak.mock.calls[0][0];
    expect(utterance).toMatchObject({ text: 'bear', lang: 'en-US', rate: 0.8 });
  });

  it('stays silent when sound is off unless forced', () => {
    const synth = installSpeech();
    setSoundEnabled(false);
    expect(getSoundEnabled()).toBe(false);
    expect(speak('bear')).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
    expect(speak('bear', { force: true })).toBe(true);
    expect(synth.speak).toHaveBeenCalledTimes(1);
  });

  it('stops talking when sound is switched off', () => {
    const synth = installSpeech();
    setSoundEnabled(false);
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('ignores empty text', () => {
    installSpeech();
    expect(speak('')).toBe(false);
  });
});
