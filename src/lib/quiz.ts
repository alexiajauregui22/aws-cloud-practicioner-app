import { DOMAINS } from "@/data/domains";
import { GENERATORS } from "@/data/generators";
import { bankQuestions, getQuestion } from "@/lib/bank";
import { freshSeed } from "@/lib/rng";
import { lastByQuestion } from "@/lib/stats";
import type { AppState } from "@/lib/store";
import type { DomainId, Level, Question } from "@/lib/types";
import { shuffle } from "@/lib/utils";

export interface Prepared {
  q: Question;
  /** orden en que se muestran las opciones (índices originales) */
  order: number[];
}

export const prepare = (q: Question): Prepared => ({ q, order: shuffle(q.options.map((_, i) => i)) });

const DAY = 86_400_000;

/**
 * Clasifica una pregunta fija para no repetir:
 * 0 nunca vista · 1 fallada hace más de un día · 2 acertada y ya descansó · 3 vista hace poco (último recurso)
 */
function rankFor(s: AppState) {
  const last = lastByQuestion(s.attempts);
  const now = Date.now();
  return (q: Question) => {
    const a = last.get(q.id);
    if (!a) return 0;
    if (!a.correct) return now - a.at > DAY ? 1 : 3;
    return now - a.at > s.cooldownDays * DAY ? 2 : 3;
  };
}

/** Variantes nuevas de los generadores que cumplen los filtros */
function generated(opts: { domain?: DomainId | null; levels?: Level[] | null; count: number }): Question[] {
  const gens = GENERATORS.filter((g) => (!opts.domain || g.domain === opts.domain) && (!opts.levels || opts.levels.includes(g.level)));
  if (!gens.length || opts.count <= 0) return [];
  // como máximo una variante por generador en cada sesión, para no repetir el mismo tipo de cálculo
  return shuffle(gens)
    .slice(0, opts.count)
    .map((g) => g.make(freshSeed()));
}

export interface PickInfo {
  fresh: number;
  generated: number;
  repeated: number;
}

/**
 * Elige preguntas sin repetir: primero las nunca vistas, luego las falladas,
 * luego las acertadas que ya descansaron. Si faltan, completa con variantes
 * generadas (siempre nuevas) y solo al final repite preguntas recientes.
 */
export function pickPractice(
  s: AppState,
  opts: { domain?: DomainId | null; level?: Level | null; levels?: Level[]; count: number; onlyMistakes?: boolean },
  info?: PickInfo
): Prepared[] {
  const last = lastByQuestion(s.attempts);
  const levels = opts.level ? [opts.level] : (opts.levels ?? null);
  let pool = bankQuestions(s).filter(
    (q) => (!opts.domain || q.domain === opts.domain) && (!levels || levels.includes(q.level))
  );
  if (opts.onlyMistakes) {
    const wrong = pool.filter((q) => last.get(q.id)?.correct === false);
    // las generadas falladas también vuelven, con la misma semilla (mismos números)
    const genIds = [...new Set(s.attempts.filter((a) => a.qid.startsWith("g:")).map((a) => a.qid))].filter(
      (id) => last.get(id)?.correct === false
    );
    const gen = genIds
      .map((id) => getQuestion(id, s))
      .filter((q): q is Question => !!q && (!opts.domain || q.domain === opts.domain) && (!levels || levels.includes(q.level)));
    return shuffle([...wrong, ...gen]).slice(0, opts.count).map(prepare);
  }
  const rank = rankFor(s);
  const buckets = [0, 1, 2, 3].map((r) => shuffle(pool.filter((q) => rank(q) === r)));
  const fresh = [...buckets[0], ...buckets[1], ...buckets[2]];

  // con generadores activos, ~30% de cada sesión son variantes de cálculo y escenario
  const genTarget = s.useGenerated ? Math.round(opts.count * 0.3) : 0;
  let take = fresh.slice(0, opts.count - genTarget);
  const gen = s.useGenerated ? generated({ domain: opts.domain, levels, count: opts.count - take.length }) : [];
  // si no hay generadores para estos filtros, usa más preguntas fijas
  if (take.length + gen.length < opts.count) take = fresh.slice(0, opts.count - gen.length);
  const repeated = buckets[3].slice(0, Math.max(0, opts.count - take.length - gen.length));
  if (info) Object.assign(info, { fresh: take.length, generated: gen.length, repeated: repeated.length });
  return shuffle([...take, ...gen, ...repeated]).map(prepare);
}

const FULL = 65;
const MINI = 20;

/** Simulacro con la distribución oficial por dominio, priorizando preguntas que no has visto */
export function buildExam(kind: "full" | "mini", s: AppState): Prepared[] {
  const total = kind === "full" ? FULL : MINI;
  const counts = DOMAINS.map((d) => Math.round((d.weight / 100) * total));
  // ajusta redondeo para sumar exactamente el total
  let diff = total - counts.reduce((a, b) => a + b, 0);
  let i = 2; // ajusta en Tecnología primero (dominio más grande)
  while (diff !== 0) {
    counts[i] += Math.sign(diff);
    diff -= Math.sign(diff);
    i = (i + 1) % counts.length;
  }
  const rank = rankFor(s);
  const bank = bankQuestions(s);
  const picked = DOMAINS.flatMap((d, idx) => {
    const qs = bank.filter((q) => q.domain === d.id);
    const ordered = [0, 1, 2, 3].flatMap((r) => shuffle(qs.filter((q) => rank(q) === r)));
    const notRecent = ordered.filter((q) => rank(q) < 3);
    const genCount = s.useGenerated ? Math.max(Math.round(counts[idx] * 0.2), counts[idx] - notRecent.length) : 0;
    const gen = generated({ domain: d.id, count: Math.min(genCount, counts[idx]) });
    return [...ordered.slice(0, counts[idx] - gen.length), ...gen];
  });
  return shuffle(picked).map(prepare);
}

export const examMinutes = (kind: "full" | "mini") => (kind === "full" ? 90 : 28);

export function isCorrect(q: Question, chosen: number[]) {
  if (chosen.length !== q.answer.length) return false;
  return q.answer.every((a) => chosen.includes(a));
}

/** Puntaje aproximado en escala 100-1000 */
export const scaledScore = (correct: number, total: number) =>
  total === 0 ? 100 : Math.round(100 + (900 * correct) / total);

export const PASS = 700;
