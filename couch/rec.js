// Records one short sound and tidies it up: silence cut off, volume evened out. Used by the phones and by the big screen.
const Rec = (() => {
  const RATE = 22050, MAX = 1.6; let live = null;
  // resolves to {rate, pcm: Int16Array}; calling it again while it records stops the recording early
  async function take(onState = () => {}) {
    if (live) { live(); return null; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error('none');
    let stop; const early = new Promise(r => stop = r); live = stop;
    let stream; try {
      stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: true}});
      const mr = new MediaRecorder(stream), parts = []; mr.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise(r => mr.onstop = r);
      mr.start(); onState('rec'); await Promise.race([early, new Promise(r => setTimeout(r, MAX * 1000 + 500))]); mr.stop(); await done; onState('work');
      const ac = new (window.AudioContext || window.webkitAudioContext)(), buf = await ac.decodeAudioData(await new Blob(parts, {type: mr.mimeType}).arrayBuffer()); ac.close();
      return tidy(buf);
    } finally { live = null; stream?.getTracks().forEach(t => t.stop()); onState(''); }
  }
  async function tidy(buf) {
    const len = Math.max(1, Math.ceil(buf.duration * RATE)), off = new OfflineAudioContext(1, len, RATE), s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(); const x = (await off.startRendering()).getChannelData(0);
    let peak = 0; for (let i = 800; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i])); if (peak < .01) throw Error('quiet');
    const lim = Math.max(.012, peak * .12); let a = 800; while (a < x.length && Math.abs(x[a]) < lim) a++; let b = x.length - 1; while (b > a && Math.abs(x[b]) < lim * .6) b--;
    a = Math.max(0, a - 220); b = Math.min(x.length, b + 900, a + MAX * RATE); const n = Math.floor(b - a), pcm = new Int16Array(n), k = .92 / peak, fade = Math.min(700, n >> 2);
    for (let i = 0; i < n; i++) pcm[i] = Math.max(-1, Math.min(1, x[a + i] * k * Math.min(1, i / 60, (n - i) / fade))) * 32767; return {rate: RATE, pcm};
  }
  const why = e => e?.message === 'quiet' ? 'That was too quiet. Try again, closer to the microphone.' : e?.message === 'none' ? 'This browser cannot record.' : e?.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this page and try again.' : e?.name === 'NotFoundError' ? 'No microphone found.' : 'That did not work. Try again.';
  // in small text pieces, because a message to the big screen may only be about 16 KB
  const pack = pcm => { const b = new Uint8Array(pcm.buffer), out = []; for (let i = 0; i < b.length; i += 7500) { let s = ''; for (const v of b.subarray(i, i + 7500)) s += String.fromCharCode(v); out.push(btoa(s)); } return out; };
  const unpack = l => { const s = l.map(atob).join(''), b = new Uint8Array(s.length & ~1); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Int16Array(b.buffer); };
  return {take, why, pack, unpack, busy: () => !!live};
})();
