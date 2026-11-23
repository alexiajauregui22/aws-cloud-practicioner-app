/**
 * Voz con la Web Speech API del navegador: usa las voces del sistema
 * (en Mac/iPhone las de Apple, en Windows las de Microsoft, en Chrome las de Google).
 * No envía audio a ningún servidor propio.
 */
import type { L, Lang } from "@/lib/types";

export type Host = "a" | "b";

export interface SpokenLine {
  who: Host;
  text: L;
}

export const HOSTS: Record<Host, { name: string; role: L }> = {
  a: { name: "Nova", role: { es: "pregunta como estudiante", en: "asks like a student" } },
  b: { name: "Atlas", role: { es: "explica como arquitecto AWS", en: "explains like an AWS architect" } },
};

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

// voces que suelen sonar femeninas o masculinas, para dar a cada presentador una voz distinta
const FEMALE = /samantha|paulina|m[oó]nica|sabina|helena|elvira|dalia|zira|jenny|aria|ava|allison|susan|karen|moira|tessa|victoria|female|mujer|marisol|lupe|siri.*(1|female)|google español$/i;
const MALE = /daniel|jorge|diego|juan|pablo|ra[uú]l|alvaro|álvaro|alex|fred|guy|david|mark|tom|aaron|arthur|male|hombre|enrique|carlos|siri.*(2|male)/i;

export function voicesFor(lang: Lang): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  const mine = all.filter((v) => v.lang.toLowerCase().startsWith(lang));
  // primero las de mejor calidad (Premium/Enhanced/Natural) y las locales
  const score = (v: SpeechSynthesisVoice) =>
    (/(premium|enhanced|natural|neural|siri)/i.test(v.name) ? 4 : 0) + (v.localService ? 1 : 0) + (/google/i.test(v.name) ? 2 : 0) +
    // en español, prioriza variantes latinoamericanas
    (/^es-(MX|US|419|PE|CO|AR|CL)/i.test(v.lang) ? 1 : 0);
  return mine.sort((x, y) => score(y) - score(x));
}

/** Elige voz para un presentador: la guardada, o una con el "género" esperado, o la que haya */
export function pickVoice(lang: Lang, host: Host, preferred?: string): SpeechSynthesisVoice | null {
  const list = voicesFor(lang);
  if (!list.length) return null;
  if (preferred) {
    const p = list.find((v) => v.name === preferred);
    if (p) return p;
  }
  const re = host === "a" ? FEMALE : MALE;
  const other = host === "a" ? MALE : FEMALE;
  return list.find((v) => re.test(v.name)) ?? list.find((v) => !other.test(v.name)) ?? list[host === "a" ? 0 : Math.min(1, list.length - 1)];
}

/** Espera a que el navegador cargue las voces (Chrome las carga de forma asíncrona) */
export function onVoicesReady(cb: () => void) {
  if (!speechSupported()) return () => {};
  cb();
  window.speechSynthesis.addEventListener("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
}

export interface PlayOptions {
  lang: Lang;
  rate: number;
  voiceA?: string;
  voiceB?: string;
}

type Listener = (s: PlayerState) => void;
export interface PlayerState {
  playing: boolean;
  paused: boolean;
  index: number;
  /** id de lo que se está reproduciendo */
  key: string | null;
}

/** Reproductor de una conversación línea por línea */
class Player {
  state: PlayerState = { playing: false, paused: false, index: -1, key: null };
  private lines: SpokenLine[] = [];
  private opts: PlayOptions = { lang: "es", rate: 1 };
  private token = 0;
  private listeners = new Set<Listener>();
  private keepAlive: number | undefined;

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  private set(p: Partial<PlayerState>) {
    this.state = { ...this.state, ...p };
    for (const l of this.listeners) l(this.state);
  }

  play(key: string, lines: SpokenLine[], opts: PlayOptions, from = 0) {
    if (!speechSupported()) return;
    this.stop();
    this.lines = lines;
    this.opts = opts;
    this.set({ playing: true, paused: false, key });
    // Chrome corta la voz tras ~15 s sin actividad: un pause/resume periódico lo evita
    this.keepAlive = window.setInterval(() => {
      const s = window.speechSynthesis;
      if (s.speaking && !s.paused) {
        s.pause();
        s.resume();
      }
    }, 10_000);
    this.speak(from, ++this.token);
  }

  private speak(i: number, token: number) {
    if (token !== this.token) return;
    if (i >= this.lines.length) {
      this.finish();
      return;
    }
    this.set({ index: i });
    const line = this.lines[i];
    const u = new SpeechSynthesisUtterance(line.text[this.opts.lang]);
    const v = pickVoice(this.opts.lang, line.who, line.who === "a" ? this.opts.voiceA : this.opts.voiceB);
    if (v) u.voice = v;
    u.lang = v?.lang ?? (this.opts.lang === "es" ? "es-ES" : "en-US");
    u.rate = this.opts.rate;
    // si ambas voces son la misma, el tono las distingue
    const same = pickVoice(this.opts.lang, "a", this.opts.voiceA)?.name === pickVoice(this.opts.lang, "b", this.opts.voiceB)?.name;
    u.pitch = same ? (line.who === "a" ? 1.2 : 0.82) : 1;
    u.onend = () => window.setTimeout(() => this.speak(i + 1, token), 260);
    u.onerror = (e) => {
      if (e.error === "interrupted" || e.error === "canceled") return;
      this.speak(i + 1, token);
    };
    window.speechSynthesis.speak(u);
  }

  pause() {
    if (!this.state.playing) return;
    window.speechSynthesis.pause();
    this.set({ paused: true });
  }

  resume() {
    if (!this.state.playing) return;
    window.speechSynthesis.resume();
    this.set({ paused: false });
  }

  /** Salta a una línea */
  seek(i: number) {
    if (!this.state.key) return;
    this.play(this.state.key, this.lines, this.opts, Math.max(0, Math.min(this.lines.length - 1, i)));
  }

  private finish() {
    window.clearInterval(this.keepAlive);
    this.set({ playing: false, paused: false, index: -1 });
  }

  stop() {
    this.token++;
    window.clearInterval(this.keepAlive);
    if (speechSupported()) window.speechSynthesis.cancel();
    this.set({ playing: false, paused: false, index: -1, key: null });
  }
}

export const player = new Player();
