import type { DomainId, L } from "@/lib/types";

/** Una pantalla de la consola recreada; cada paso es un "fotograma" del video */
export interface ConsoleStep {
  /** ruta de migas de pan, como en la consola */
  crumb: string[];
  /** título de la página (en inglés, como aparece en la consola) */
  heading: string;
  /** narración del paso */
  caption: L;
  kind: "form" | "table" | "detail" | "terminal" | "chart";
  fields?: { label: string; value: string; hl?: boolean }[];
  table?: { cols: string[]; rows: string[][]; hl?: number };
  lines?: string[];
  bars?: { label: string; value: number; hl?: boolean }[];
  /** botón que se resalta como siguiente acción */
  action?: string;
  /** aviso o banner que aparece en la pantalla */
  banner?: { tone: "info" | "warn" | "ok"; text: string };
}

export interface Case {
  id: string;
  domain: Extract<DomainId, "security" | "technology" | "billing">;
  /** servicio principal (id del catálogo) */
  service: string;
  related?: string[];
  title: L;
  /** quién lo aplica en una empresa */
  who: L;
  /** dónde se encuentra (consola, CLI) */
  where: L;
  /** para qué sirve */
  why: L;
  /** cuándo usarlo: casos concretos */
  when: L[];
  /** cuándo no, o con qué se confunde */
  notWhen: L;
  /** la trampa típica del examen */
  trap: L;
  /** cifras que conviene saber */
  numbers?: L[];
  steps: ConsoleStep[];
  /** página oficial */
  docs: string;
}

export const t = (es: string, en: string): L => ({ es, en });
