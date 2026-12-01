"use client";

/**
 * Generates a clean, modern audio notification chime using Web Audio API.
 * Does not require external .mp3 files or network assets.
 */
export function playNotificationChime() {
  if (typeof window === "undefined") return;

  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) return;

    const audioCtx = new AudioContextClass();

    // Create primary oscillator (high gentle tone)
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();

    // Create harmonic oscillator (warm overtone)
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();

    const now = audioCtx.currentTime;

    // Pitch: D5 (587.33 Hz) fading up to A5 (880 Hz)
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);

    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.22);

    gain2.gain.setValueAtTime(0.05, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);

    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);

    osc1.start(now);
    osc1.stop(now + 0.45);

    osc2.start(now + 0.08);
    osc2.stop(now + 0.55);
  } catch (error) {
    // Audio context may be restricted before first user interaction
    console.debug("Audio notification chime prevented by browser policy", error);
  }
}

