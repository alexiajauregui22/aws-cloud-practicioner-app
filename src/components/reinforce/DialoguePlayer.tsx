import { Pause, Play, SkipBack, SkipForward, Square } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { ServiceChip } from "@/components/study/ServiceIcon";
import { termsIn } from "@/data/glossary";
import { usePlayer, useVoices } from "@/hooks/usePlayer";
import { useLang } from "@/lib/i18n";
import { HOSTS, pickVoice, player, type SpokenLine } from "@/lib/speech";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function Avatar({ who, active }: { who: "a" | "b"; active?: boolean }) {
  return (
    <span
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-full font-display text-[17px] font-semibold",
        who === "a" ? "bg-gradient-to-br from-[#f0d060] to-[#c9a227] text-abyss" : "bg-gradient-to-br from-[#5b3a8a] to-[#2e1a47] text-ivory ring-1 ring-hairline-strong"
      )}
    >
      {HOSTS[who].name[0]}
      {active ? <span className="absolute -inset-1 animate-ping rounded-full border border-gilt-pale/60" /> : null}
    </span>
  );
}

/** Onda animada mientras hablan */
function Wave({ on }: { on: boolean }) {
  return (
    <span aria-hidden className="flex h-5 items-end gap-[3px]">
      {[0, 1, 2, 3, 4].map((k) => (
        <span
          className={cn("w-[3px] rounded-full bg-gilt-pale", on ? "animate-[wave_0.9s_ease-in-out_infinite]" : "h-1 opacity-40")}
          key={k}
          style={on ? { animationDelay: `${k * 0.12}s`, height: "100%" } : undefined}
        />
      ))}
    </span>
  );
}

export function VoiceSettings() {
  const s = useStore();
  const { x, lang } = useLang();
  const { voices, supported } = useVoices(lang);
  if (!supported)
    return (
      <p className="text-[13.5px] text-wine-soft">
        {x("Tu navegador no tiene síntesis de voz. Prueba Chrome, Edge o Safari.", "Your browser has no speech synthesis. Try Chrome, Edge or Safari.")}
      </p>
    );
  if (!voices.length)
    return (
      <p className="text-[13.5px] text-mist">
        {x(
          "No encontramos voces para este idioma en tu sistema. Instala una voz en español o inglés (Mac/iPhone: Ajustes > Accesibilidad > Contenido leído; Windows: Configuración > Hora e idioma > Voz) y recarga la página.",
          "We couldn't find voices for this language on your system. Install a Spanish or English voice (Mac/iPhone: Settings > Accessibility > Spoken Content; Windows: Settings > Time & language > Speech) and reload the page."
        )}
      </p>
    );
  const sel = "w-full rounded-[10px] border border-hairline bg-abyss/60 px-3 py-2 text-[13.5px] text-ivory focus:border-gilt focus:outline-none";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {(["a", "b"] as const).map((h) => (
        <label className="block text-[13px] text-mist" key={h}>
          {x(`Voz de ${HOSTS[h].name}`, `${HOSTS[h].name}'s voice`)}
          <select className={cn(sel, "mt-1.5")} onChange={(e) => actions.setVoices(h === "a" ? { a: e.target.value } : { b: e.target.value })} value={pickVoice(lang, h, h === "a" ? s.voices.a : s.voices.b)?.name ?? ""}>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="block text-[13px] text-mist">
        {x("Velocidad", "Speed")} · {s.voices.rate.toFixed(2)}×
        <input
          className="mt-3 w-full accent-[#c9a227]"
          max={1.5}
          min={0.7}
          onChange={(e) => actions.setVoices({ rate: Number(e.target.value) })}
          step={0.05}
          type="range"
          value={s.voices.rate}
        />
      </label>
      {voices.length < 2 ? (
        <p className="text-[12.5px] text-faint sm:col-span-3">
          {x(
            "Tu sistema tiene una sola voz en este idioma; la app cambia el tono para distinguir a cada presentador. En Mac/iPhone puedes descargar más voces (incluidas las de Siri) en Ajustes > Accesibilidad > Contenido leído; en Windows, en Configuración > Hora e idioma > Voz.",
            "Your system has a single voice for this language; the app changes pitch to tell the hosts apart. On Mac/iPhone you can download more voices (including Siri voices) in Settings > Accessibility > Spoken Content; on Windows, in Settings > Time & language > Speech."
          )}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Reproduce una conversación entre Nova y Atlas con transcripción resaltada
 * y un panel "¿De qué hablan?" con los términos de la línea actual.
 */
export function DialoguePlayer({ id, lines, compact }: { id: string; lines: SpokenLine[]; compact?: boolean }) {
  const s = useStore();
  const { x, tl, lang } = useLang();
  const ps = usePlayer();
  const mine = ps.key === id;
  const current = mine ? ps.index : -1;
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (current < 0) return;
    const el = listRef.current?.children[current] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [current]);

  // si cambia el idioma mientras suena, continúa en el nuevo idioma
  useEffect(() => {
    if (mine && ps.playing) player.play(id, lines, { lang, rate: s.voices.rate, voiceA: s.voices.a, voiceB: s.voices.b }, Math.max(0, ps.index));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const start = (from = 0) => player.play(id, lines, { lang, rate: s.voices.rate, voiceA: s.voices.a, voiceB: s.voices.b }, from);

  const focusText = current >= 0 ? tl(lines[current].text) : lines.map((l) => tl(l.text)).join(" ");
  const terms = useMemo(() => termsIn(focusText).slice(0, current >= 0 ? 6 : 10), [focusText, current]);

  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-5", !compact && "xl:grid-cols-[minmax(0,1fr)_280px]")}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {!mine || !ps.playing ? (
            <button className="inline-flex h-11 items-center gap-2 rounded-full bg-gilt px-5 text-[14px] font-semibold text-abyss hover:bg-gilt-pale" onClick={() => start(0)} type="button">
              <Play className="size-4" /> {x("Escuchar conversación", "Play conversation")}
            </button>
          ) : ps.paused ? (
            <button className="inline-flex h-11 items-center gap-2 rounded-full bg-gilt px-5 text-[14px] font-semibold text-abyss" onClick={() => player.resume()} type="button">
              <Play className="size-4" /> {x("Continuar", "Resume")}
            </button>
          ) : (
            <button className="inline-flex h-11 items-center gap-2 rounded-full bg-gilt px-5 text-[14px] font-semibold text-abyss" onClick={() => player.pause()} type="button">
              <Pause className="size-4" /> {x("Pausa", "Pause")}
            </button>
          )}
          {mine && ps.playing ? (
            <>
              <button aria-label={x("Línea anterior", "Previous line")} className="grid size-11 place-items-center rounded-full border border-hairline text-mist hover:text-ivory" onClick={() => player.seek(ps.index - 1)} type="button">
                <SkipBack className="size-4" />
              </button>
              <button aria-label={x("Línea siguiente", "Next line")} className="grid size-11 place-items-center rounded-full border border-hairline text-mist hover:text-ivory" onClick={() => player.seek(ps.index + 1)} type="button">
                <SkipForward className="size-4" />
              </button>
              <button aria-label={x("Detener", "Stop")} className="grid size-11 place-items-center rounded-full border border-hairline text-mist hover:text-ivory" onClick={() => player.stop()} type="button">
                <Square className="size-4" />
              </button>
            </>
          ) : null}
          <span className="ml-1">
            <Wave on={mine && ps.playing && !ps.paused} />
          </span>
          <span className="ml-auto text-[12.5px] text-faint">
            {lang === "es" ? "Español" : "English"} · {x("cambia el idioma arriba", "switch language above")}
          </span>
        </div>

        <ol className={cn("mt-5 space-y-2 overflow-y-auto pr-1", compact ? "max-h-[420px]" : "max-h-[560px]")} ref={listRef}>
          {lines.map((l, k) => (
            <li key={k}>
              <button
                className={cn(
                  "flex w-full items-start gap-3 rounded-[14px] border px-3 py-2.5 text-left transition-colors",
                  k === current ? "border-gilt/60 bg-gilt/10" : "border-transparent hover:bg-ivory/5"
                )}
                onClick={() => start(k)}
                title={x("Escuchar desde aquí", "Play from here")}
                type="button"
              >
                <Avatar active={k === current && !ps.paused} who={l.who} />
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold text-mist">
                    {HOSTS[l.who].name} <span className="font-normal text-faint">· {tl(HOSTS[l.who].role)}</span>
                  </span>
                  <span className={cn("block text-[15px] leading-relaxed", k === current ? "text-ivory" : "text-ivory/80")}>{tl(l.text)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <aside className="inset h-fit rounded-[16px] p-4 lg:sticky lg:top-6">
        <p className="font-display text-[20px] text-ivory">{x("¿De qué hablan?", "What are they talking about?")}</p>
        <p className="mt-1 text-[12.5px] text-faint">
          {current >= 0 ? x("Términos de la línea que suena ahora.", "Terms in the line playing now.") : x("Términos de todo el episodio.", "Terms across the whole episode.")}
        </p>
        <div className="mt-4 space-y-3">
          {terms.length === 0 ? <p className="text-[13px] text-mist">{x("Sin términos técnicos en esta línea.", "No technical terms in this line.")}</p> : null}
          {terms.map((t) => (
            <div className="border-hairline border-t pt-3 first:border-0 first:pt-0" key={t.id}>
              <p className="text-[13.5px] font-semibold text-gilt-pale">{t.term}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ivory/85">{tl(t.def)}</p>
              {t.service ? (
                <div className="mt-2">
                  <ServiceChip id={t.service} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
