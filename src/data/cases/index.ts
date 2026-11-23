import type { L, Lang } from "@/lib/types";
import { BILLING_CASES } from "./billing";
import { SECURITY_CASES } from "./security";
import { TECHNOLOGY_CASES } from "./technology";
import type { Case } from "./types";

export type { Case, ConsoleStep } from "./types";

export const CASES: Case[] = [...SECURITY_CASES, ...TECHNOLOGY_CASES, ...BILLING_CASES];
export const CASE_BY_ID: Record<string, Case> = Object.fromEntries(CASES.map((c) => [c.id, c]));

export interface DialogueLine {
  who: "a" | "b";
  text: L;
}

/** Convierte un caso en una conversación corta entre los dos presentadores */
export function caseDialogue(c: Case): DialogueLine[] {
  const a = (es: string, en: string): DialogueLine => ({ who: "a", text: { es, en } });
  const b = (l: L): DialogueLine => ({ who: "b", text: l });
  const join = (ls: L[], lang: Lang) => ls.map((l) => l[lang]).join(" ");
  const lines: DialogueLine[] = [
    a(`Hoy: ${c.title.es}. Empecemos por lo humano: ¿quién hace esto en una empresa?`, `Today: ${c.title.en}. Let's start with people: who does this in a company?`),
    b(c.who),
    a("¿Y dónde lo encuentro?", "And where do I find it?"),
    b(c.where),
    a("¿Para qué sirve, en una frase?", "What's it for, in one sentence?"),
    b(c.why),
    a("Dame casos reales.", "Give me real cases."),
    b({ es: join(c.when, "es"), en: join(c.when, "en") }),
    a("¿Y cuándo NO es la respuesta?", "And when is it NOT the answer?"),
    b(c.notWhen),
    a("¿Cuál es la trampa típica del examen?", "What's the typical exam trap?"),
    b(c.trap),
  ];
  if (c.numbers?.length) {
    lines.push(a("¿Algún número que deba saberme?", "Any numbers I should know?"));
    lines.push(b({ es: join(c.numbers, "es"), en: join(c.numbers, "en") }));
  }
  lines.push(a("Perfecto. Ahora míralo en la consola y luego haz el laboratorio.", "Great. Now watch it in the console and then do the lab."));
  return lines;
}
