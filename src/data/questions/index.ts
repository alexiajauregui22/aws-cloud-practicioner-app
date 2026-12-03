/**
 * Banco de preguntas estilo examen CLF-C02 (inglés, como el examen real).
 * - 1,050 preguntas de CloudCertPrep (licencia MIT, ver THIRD_PARTY_NOTICES.md)
 * - 663 preguntas originales escritas para esta app, revisadas para no duplicar las anteriores
 * Formato compacto: [id, dominio (0-3), tema, nivel (0-2), enunciado, opciones, respuestas, explicación, servicios]
 */
import type { DomainId, L, Level, Question } from "@/lib/types";
// se importa como texto para que TypeScript no tenga que inferir tipos de 1.5 MB de JSON
import raw from "./exam-bank.json?raw";

type Row = [string, number, string, number, string, string[], number[], string, string[]];

const DOMS: DomainId[] = ["concepts", "security", "technology", "billing"];
const LEVELS: Level[] = ["easy", "medium", "hard"];
const EMPTY: L = { es: "", en: "" };
// mismo texto en ambos idiomas (las preguntas del examen están en inglés)
const same = (s: string): L => ({ es: s, en: s });

export const QUESTIONS: Question[] = (JSON.parse(raw) as Row[]).map(([id, d, topic, lv, q, options, answer, explain, services]) => ({
  id,
  domain: DOMS[d],
  level: LEVELS[lv],
  topic,
  q: same(q),
  options: options.map((o) => ({ text: same(o), why: EMPTY })),
  answer,
  explain: same(explain),
  services: services.length ? services : undefined,
}));

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export const questionsByDomain = (d: DomainId) => QUESTIONS.filter((q) => q.domain === d);
