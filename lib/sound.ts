let ctx: AudioContext | null = null;
let enabled = true;

export const setSoundEnabled = (v: boolean) => { enabled = v; };
export const isSoundEnabled = () => enabled;

function ac() {
  if (typeof window === "undefined") return null;
  ctx ||= new (window.AudioContext || (window as any).webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function blip(freq: number, dur: number, type: OscillatorType = "triangle", vol = 0.05, slideTo?: number) {
  if (!enabled) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}

export const sfx = {
  move: () => blip(520, 0.05, "triangle", 0.035),
  select: () => { blip(440, 0.09, "triangle", 0.06); setTimeout(() => blip(660, 0.14, "triangle", 0.06), 70); },
  tab: () => blip(360, 0.07, "square", 0.025, 520),
  back: () => blip(480, 0.12, "triangle", 0.05, 260),
};

let current: HTMLAudioElement | null = null;
export function playCry(url?: string) {
  if (!enabled || !url) return;
  current?.pause();
  current = new Audio(url); current.volume = 0.35;
  current.play().catch(() => {});
}
