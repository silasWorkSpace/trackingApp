/**
 * Timestamp-based countdown calculation so rest timer remains accurate
 * even when the mobile browser tab is backgrounded or the screen turns off.
 */
export function calculateRemainingSeconds(endTimeMs: number | null, nowMs = Date.now()): number {
  if (!endTimeMs) return 0;
  const diff = endTimeMs - nowMs;
  if (diff <= 0) return 0;
  return Math.ceil(diff / 1000);
}

/**
 * Triggers device vibration + short Web Audio chime when rest timer finishes.
 */
export function notifyRestComplete(): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([200, 100, 200, 100, 300]);
    } catch {
      // Ignore if vibration blocked
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.18, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      playTone(880, now, 0.16);
      playTone(1174.66, now + 0.18, 0.24);
    } catch {
      // AudioContext might require user gesture on some browsers
    }
  }
}
