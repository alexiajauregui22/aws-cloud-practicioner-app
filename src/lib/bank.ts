/**
 * Banco de preguntas completo = preguntas incluidas + paquetes importados + generadores.
 * Los paquetes se pueden actualizar desde una URL (por ejemplo un JSON en GitHub)
 * o importar desde un archivo, sin tocar el código.
 */
import { regenerate } from "@/data/generators";
import { QUESTION_BY_ID, QUESTIONS } from "@/data/questions";
import { type AppState, actions, getState, type QuestionPack } from "@/lib/store";
import type { DomainId, L, Level, Option, Question } from "@/lib/types";

let cachePacks: QuestionPack[] | null = null;
let cacheAll: Question[] = QUESTIONS;
let cacheById: Record<string, Question> = QUESTION_BY_ID;

/** Preguntas fijas: incluidas + paquetes (sin generadas) */
export function bankQuestions(s: AppState = getState()): Question[] {
  if (s.packs !== cachePacks) {
    cachePacks = s.packs;
    const byId: Record<string, Question> = { ...QUESTION_BY_ID };
    for (const p of s.packs) for (const q of p.questions) if (!byId[q.id]) byId[q.id] = q;
    cacheById = byId;
    cacheAll = Object.values(byId);
  }
  return cacheAll;
}

/** Busca cualquier pregunta por id, incluidas las generadas */
export function getQuestion(id: string, s: AppState = getState()): Question | undefined {
  if (id.startsWith("g:")) return regenerate(id);
  bankQuestions(s);
  return cacheById[id];
}

/* ---------- Validación de paquetes ---------- */

const DOMAINS: DomainId[] = ["concepts", "security", "technology", "billing"];
const LEVELS: Level[] = ["easy", "medium", "hard"];

/** Acepta "texto" o { es, en }; si falta un idioma usa el otro */
function toL(v: unknown): L | null {
  if (typeof v === "string" && v.trim()) return { es: v, en: v };
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const es = typeof o.es === "string" ? o.es : "";
    const en = typeof o.en === "string" ? o.en : "";
    if (es || en) return { es: es || en, en: en || es };
  }
  return null;
}

function toQuestion(raw: unknown, packId: string, i: number): Question | string {
  if (!raw || typeof raw !== "object") return `#${i + 1}: no es un objeto`;
  const r = raw as Record<string, unknown>;
  const domain = r.domain as DomainId;
  if (!DOMAINS.includes(domain)) return `#${i + 1}: domain debe ser ${DOMAINS.join(", ")}`;
  const level = (LEVELS.includes(r.level as Level) ? r.level : "medium") as Level;
  const q = toL(r.q ?? r.question);
  if (!q) return `#${i + 1}: falta el enunciado (q)`;
  if (!Array.isArray(r.options) || r.options.length < 2 || r.options.length > 6) return `#${i + 1}: options debe tener de 2 a 6 opciones`;
  const options: Option[] = [];
  for (const o of r.options) {
    const oo = (o && typeof o === "object" && !("es" in (o as object)) ? o : { text: o }) as Record<string, unknown>;
    const text = toL(oo.text);
    if (!text) return `#${i + 1}: una opción no tiene texto`;
    options.push({ text, why: toL(oo.why) ?? { es: "", en: "" } });
  }
  const answer = (Array.isArray(r.answer) ? r.answer : [r.answer]).map(Number);
  if (!answer.length || answer.some((a) => !Number.isInteger(a) || a < 0 || a >= options.length)) return `#${i + 1}: answer apunta a una opción que no existe`;
  const id = typeof r.id === "string" && r.id ? `p:${packId}:${r.id}` : `p:${packId}:${i}`;
  return {
    id,
    domain,
    level,
    topic: typeof r.topic === "string" ? r.topic : "",
    q,
    options,
    answer: [...new Set(answer)],
    explain: toL(r.explain) ?? { es: "", en: "" },
    services: Array.isArray(r.services) ? (r.services.filter((x) => typeof x === "string") as string[]) : undefined,
  };
}

export interface ParseResult {
  pack: QuestionPack;
  errors: string[];
}

/** Convierte el JSON de un paquete. Acepta { id, name, questions: [...] } o directamente [...] */
export function parsePack(json: unknown, source: string, fallbackName: string): ParseResult {
  const obj = Array.isArray(json) ? { questions: json } : ((json ?? {}) as Record<string, unknown>);
  const rawId = typeof obj.id === "string" && obj.id ? obj.id : fallbackName.replace(/\W+/g, "-").toLowerCase();
  const id = rawId.slice(0, 40);
  const list = Array.isArray(obj.questions) ? obj.questions : [];
  const errors: string[] = [];
  const questions: Question[] = [];
  list.forEach((raw, i) => {
    const r = toQuestion(raw, id, i);
    if (typeof r === "string") errors.push(r);
    else questions.push(r);
  });
  if (!list.length) errors.push("El archivo no tiene preguntas (questions).");
  return {
    pack: {
      id,
      name: typeof obj.name === "string" ? obj.name : fallbackName,
      version: typeof obj.version === "string" ? obj.version : undefined,
      source,
      fetchedAt: Date.now(),
      questions,
    },
    errors,
  };
}

/** Guarda o reemplaza un paquete (mismo id = nueva versión) */
export function upsertPack(pack: QuestionPack) {
  actions.setPacks((packs) => [...packs.filter((p) => p.id !== pack.id), pack]);
}

export interface SyncReport {
  url: string;
  ok: boolean;
  name?: string;
  added?: number;
  total?: number;
  error?: string;
}

/** Paquetes incluidos con la app (carpeta public/packs) */
export const BUILTIN_MANIFEST = `${import.meta.env.BASE_URL}packs/index.json`;

async function fetchJson(url: string) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Descarga una URL. Puede ser un paquete o un índice { packs: ["a.json", ...] }
 * con rutas relativas al índice.
 */
async function syncUrl(url: string): Promise<SyncReport[]> {
  try {
    const data = await fetchJson(url);
    if (data && !Array.isArray(data) && Array.isArray(data.packs)) {
      const base = new URL(url, location.href);
      const all = await Promise.all(
        (data.packs as string[]).map((p) => syncUrl(new URL(p, base).toString()))
      );
      return all.flat();
    }
    const before = getState().packs.find((p) => p.id === (data?.id as string));
    const { pack, errors } = parsePack(data, url, url.split("/").pop()?.replace(".json", "") || "pack");
    if (!pack.questions.length) return [{ url, ok: false, error: errors[0] ?? "Sin preguntas válidas" }];
    upsertPack(pack);
    const prevIds = new Set(before?.questions.map((q) => q.id));
    return [{ url, ok: true, name: pack.name, total: pack.questions.length, added: pack.questions.filter((q) => !prevIds.has(q.id)).length }];
  } catch (e) {
    return [{ url, ok: false, error: e instanceof Error ? e.message : String(e) }];
  }
}

/** Paquetes incluidos: descarga los del índice y quita los que ya no están en él */
async function syncBuiltin(): Promise<SyncReport[]> {
  const base = new URL(BUILTIN_MANIFEST, location.href);
  const folder = base.toString().replace(/index\.json$/, "");
  let files: string[] = [];
  try {
    files = ((await fetchJson(base.toString())) as { packs?: string[] }).packs ?? [];
  } catch {
    return [];
  }
  const urls = files.map((f) => new URL(f, base).toString());
  actions.setPacks((ps) => ps.filter((p) => !p.source.startsWith(folder) || urls.includes(p.source)));
  return (await Promise.all(urls.map(syncUrl))).flat();
}

/** Revisa los paquetes incluidos y todas las URLs guardadas */
export async function syncAll(): Promise<SyncReport[]> {
  const res = await Promise.all([syncBuiltin(), ...getState().packUrls.map(syncUrl)]);
  return res.flat();
}

/** Al abrir la app sincroniza en silencio los paquetes incluidos */
export async function ensureBuiltinPacks() {
  await syncBuiltin();
}
