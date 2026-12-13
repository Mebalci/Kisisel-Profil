// A quiet, locally synthesised bed of sustained chords. No audio network requests.
export function ambience() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  let enabled = false,
    tick,
    step = 0;
  function chord() {
    const root = [146.83, 110, 130.81, 98][step++ % 4];
    [1, 1.5, 2, 3, 4.49].forEach((ratio, i) => {
      const note = ctx.createOscillator(),
        volume = ctx.createGain();
      const at = ctx.currentTime + i * 0.42;
      note.frequency.value = root * ratio;
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.065 / (1 + i * 0.4), at + 2.5);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 11);
      note.connect(volume).connect(master);
      note.start(at);
      note.stop(at + 11);
    });
  }
  function refresh() {
    const on = enabled && !document.hidden;
    clearInterval(tick);
    master.gain.setTargetAtTime(on ? 0.56 : 0, ctx.currentTime, 0.14);
    if (on) {
      chord();
      tick = setInterval(chord, 6400);
    }
  }
  document.addEventListener('visibilitychange', refresh);
  return {
    async toggle() {
      await ctx.resume();
      enabled = !enabled;
      refresh();
      return enabled;
    },
  };
}
