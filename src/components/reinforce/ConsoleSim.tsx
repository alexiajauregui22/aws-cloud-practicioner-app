import { ChevronLeft, ChevronRight, MousePointer2, Pause, Play, RotateCcw, Search, Volume2, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ServiceIcon } from "@/components/study/ServiceIcon";
import type { ConsoleStep } from "@/data/cases";
import { usePlayer } from "@/hooks/usePlayer";
import { useLang } from "@/lib/i18n";
import { player } from "@/lib/speech";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Tiempo en pantalla de cada paso cuando no hay narración */
const stepMs = (caption: string) => Math.min(11_000, 4200 + caption.length * 42);

function Highlight({ children, on, className }: { children: React.ReactNode; on?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-block rounded-[4px]", on && "ring-2 ring-[#c9a227] ring-offset-2 ring-offset-white", className)}>
      {children}
      {on ? (
        <motion.span
          animate={{ opacity: [0, 1, 1], x: [40, 0, 0], y: [30, 0, 0] }}
          className="pointer-events-none absolute -right-3 -bottom-4 text-[#16191f]"
          initial={{ opacity: 0 }}
          transition={{ duration: 1.1, times: [0, 0.6, 1] }}
        >
          <MousePointer2 className="size-5 fill-white drop-shadow" />
        </motion.span>
      ) : null}
    </span>
  );
}

function Screen({ step }: { step: ConsoleStep }) {
  const max = Math.max(1, ...(step.bars?.map((b) => b.value) ?? [1]));
  return (
    <div className="space-y-4">
      {step.banner ? (
        <div
          className={cn(
            "rounded-[6px] border px-3 py-2 text-[12.5px]",
            step.banner.tone === "warn" && "border-[#f89256] bg-[#fff7ed] text-[#8a3b0c]",
            step.banner.tone === "info" && "border-[#0972d3] bg-[#f2f8fd] text-[#0b4a86]",
            step.banner.tone === "ok" && "border-[#29ad32] bg-[#f2fcf3] text-[#1d6b22]"
          )}
        >
          {step.banner.text}
        </div>
      ) : null}

      {step.fields && step.kind !== "table" ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          {step.fields.map((f) => (
            <div key={f.label}>
              <dt className="text-[12px] font-bold text-[#16191f]">{f.label}</dt>
              <dd className="mt-1">
                <Highlight on={f.hl}>
                  <span className="block min-w-[10rem] rounded-[6px] border border-[#8c8c94] bg-white px-2.5 py-1.5 text-[13px] text-[#16191f]">{f.value}</span>
                </Highlight>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {step.kind === "table" && step.fields ? (
        <div className="flex flex-wrap gap-3">
          {step.fields.map((f) => (
            <Highlight key={f.label} on={f.hl}>
              <span className="inline-flex items-center gap-2 rounded-[6px] border border-[#8c8c94] bg-white px-2.5 py-1.5 text-[12.5px] text-[#16191f]">
                <Search className="size-3.5 text-[#5f6b7a]" />
                {f.value}
              </span>
            </Highlight>
          ))}
        </div>
      ) : null}

      {step.table ? (
        <div className="overflow-x-auto rounded-[8px] border border-[#e9ebed]">
          <table className="w-full min-w-[420px] text-left text-[12.5px]">
            <thead className="bg-[#fafafa] text-[#414d5c]">
              <tr>
                {step.table.cols.map((c) => (
                  <th className="border-[#e9ebed] border-b px-3 py-2 font-bold" key={c}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {step.table.rows.map((r, i) => (
                <tr className={cn("border-[#e9ebed] border-b last:border-0", step.table?.hl === i && "bg-[#f2f8fd] outline-2 outline-[#c9a227] -outline-offset-2")} key={r.join("|")}>
                  {r.map((c, j) => (
                    <td className={cn("px-3 py-2 text-[#16191f]", j === 0 && "text-[#0972d3]", /DENY|Noncompliant|Action needed|High|Over-provisioned/.test(c) && "font-bold text-[#d91515]")} key={j}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {step.lines ? (
        <pre className="overflow-x-auto rounded-[8px] bg-[#0f1b2a] p-4 font-mono text-[12.5px] leading-[1.65] text-[#d1d5db]">
          {step.lines.map((l, i) => (
            <motion.span
              animate={{ opacity: 1 }}
              className={cn("block", /REPORT|Billed|AccessDenied|error/i.test(l) && "text-[#f0d060]", l.startsWith("#") && "text-[#7dd3fc]", l.startsWith("$") && "text-[#a7f3d0]")}
              initial={{ opacity: 0 }}
              key={i}
              transition={{ delay: 0.18 * i }}
            >
              {l || " "}
            </motion.span>
          ))}
        </pre>
      ) : null}

      {step.bars ? (
        <div className="space-y-2">
          {step.bars.map((b, i) => (
            <div className="flex items-center gap-3 text-[12.5px]" key={b.label}>
              <span className="w-28 shrink-0 truncate text-[#414d5c]">{b.label}</span>
              <div className="h-5 flex-1 rounded-[3px] bg-[#f4f4f4]">
                <motion.div
                  animate={{ width: `${(b.value / max) * 100}%` }}
                  className={cn("h-full rounded-[3px]", b.hl ? "bg-[#c9a227]" : "bg-[#688ae8]")}
                  initial={{ width: 0 }}
                  transition={{ delay: 0.08 * i, duration: 0.6 }}
                />
              </div>
              <span className="w-12 text-right font-bold text-[#16191f] tabular-nums">{b.value}</span>
            </div>
          ))}
        </div>
      ) : null}

      {step.action ? (
        <div className="flex justify-end pt-1">
          <Highlight on>
            <span className="inline-block rounded-full bg-[#ff9900] px-4 py-1.5 text-[13px] font-bold text-[#16191f]">{step.action}</span>
          </Highlight>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Recreación de la consola de AWS reproducida como un video corto:
 * avanza sola, resalta el control que importa y puede narrar cada paso.
 */
export function ConsoleSim({ id, steps, service }: { id: string; steps: ConsoleStep[]; service: string }) {
  const { x, tl, lang } = useLang();
  const { voices } = useStore();
  const ps = usePlayer();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [narrate, setNarrate] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const spoke = useRef(false);
  const step = steps[i];
  const key = `console-${id}-${i}`;
  const dur = stepMs(tl(step.caption));

  // reinicia al cambiar de caso
  useEffect(() => {
    setI(0);
    setPlaying(false);
    setElapsed(0);
  }, [id]);

  // narración: lee el paso y avanza cuando termina
  useEffect(() => {
    if (!playing || !narrate) return;
    spoke.current = false;
    player.play(key, [{ who: "b", text: step.caption }], { lang, rate: voices.rate, voiceA: voices.a, voiceB: voices.b });
    return () => {
      if (player.state.key === key) player.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, narrate, i, lang]);

  useEffect(() => {
    if (!playing || !narrate) return;
    if (ps.key === key && ps.playing) spoke.current = true;
    if (spoke.current && !ps.playing) {
      spoke.current = false;
      if (i < steps.length - 1) setI(i + 1);
      else setPlaying(false);
    }
  }, [ps, playing, narrate, key, i, steps.length]);

  // sin narración: temporizador
  useEffect(() => {
    if (!playing || narrate) return;
    const start = Date.now() - elapsed;
    const tick = window.setInterval(() => {
      const e = Date.now() - start;
      if (e >= dur) {
        window.clearInterval(tick);
        setElapsed(0);
        if (i < steps.length - 1) setI((v) => v + 1);
        else setPlaying(false);
      } else setElapsed(e);
    }, 100);
    return () => window.clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, narrate, i, dur]);

  const go = (n: number) => {
    setElapsed(0);
    setI(Math.max(0, Math.min(steps.length - 1, n)));
  };
  const progress = playing && !narrate ? elapsed / dur : 0;
  const ended = !playing && i === steps.length - 1 && elapsed === 0;

  return (
    <div>
      <div className="overflow-hidden rounded-[14px] border border-hairline bg-white shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
        {/* barra superior de la consola */}
        <div className="flex items-center gap-3 bg-[#161d26] px-3 py-2 text-[12px] text-[#d1d5db]">
          <span className="font-bold tracking-tight text-white">Console</span>
          <span className="hidden items-center gap-1.5 rounded-[6px] border border-[#414d5c] px-2 py-1 text-[#8d99a8] sm:flex sm:w-64">
            <Search className="size-3.5" /> Search
          </span>
          <span className="ml-auto">N. Virginia ▾</span>
          <span className="hidden sm:inline">student @ 1234-5678-9012 ▾</span>
        </div>
        {/* segmentos de progreso del "video" */}
        <div className="flex gap-1 bg-[#161d26] px-3 pb-2">
          {steps.map((_, k) => (
            <button aria-label={x(`Ir al paso ${k + 1}`, `Go to step ${k + 1}`)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20" key={k} onClick={() => go(k)} type="button">
              <span className="block h-full bg-[#ff9900]" style={{ width: k < i ? "100%" : k === i ? `${playing ? (narrate ? 60 : progress * 100) : 0}%` : "0%" }} />
            </button>
          ))}
        </div>
        <div className="min-h-[320px] bg-white px-4 py-4 sm:px-6">
          <nav className="flex flex-wrap items-center gap-1 text-[12px] text-[#0972d3]">
            {step.crumb.map((c, k) => (
              <span className="flex items-center gap-1" key={k}>
                {k > 0 ? <ChevronRight className="size-3 text-[#8c8c94]" /> : null}
                <span className={k === step.crumb.length - 1 ? "text-[#5f6b7a]" : ""}>{c}</span>
              </span>
            ))}
          </nav>
          <div className="mt-3 mb-4 flex items-center gap-3">
            <ServiceIcon id={service} size={28} />
            <h3 className="font-sans text-[20px] font-bold text-[#16191f]">{step.heading}</h3>
          </div>
          <AnimatePresence mode="wait">
            <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} initial={{ opacity: 0, y: 8 }} key={key} transition={{ duration: 0.28 }}>
              <Screen step={step} />
            </motion.div>
          </AnimatePresence>
        </div>
        {/* subtítulo */}
        <div className="border-[#e9ebed] border-t bg-[#0f141a] px-4 py-3 text-[14px] leading-relaxed text-white sm:px-6">
          <span className="mr-2 font-bold text-[#ff9900]">
            {i + 1}/{steps.length}
          </span>
          {tl(step.caption)}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          className="inline-flex h-10 items-center gap-2 rounded-full bg-gilt px-4 text-[13.5px] font-semibold text-abyss hover:bg-gilt-pale"
          onClick={() => {
            if (ended) go(0);
            setPlaying((p) => !p);
          }}
          type="button"
        >
          {playing ? <Pause className="size-4" /> : ended ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
          {playing ? x("Pausa", "Pause") : ended ? x("Ver de nuevo", "Replay") : x("Reproducir", "Play")}
        </button>
        <button aria-label={x("Paso anterior", "Previous step")} className="grid size-10 place-items-center rounded-full border border-hairline text-mist hover:text-ivory" onClick={() => go(i - 1)} type="button">
          <ChevronLeft className="size-4" />
        </button>
        <button aria-label={x("Paso siguiente", "Next step")} className="grid size-10 place-items-center rounded-full border border-hairline text-mist hover:text-ivory" onClick={() => go(i + 1)} type="button">
          <ChevronRight className="size-4" />
        </button>
        <button
          aria-pressed={narrate}
          className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[13px]", narrate ? "border-gilt text-gilt-pale" : "border-hairline text-mist hover:text-ivory")}
          onClick={() => {
            if (narrate) player.stop();
            setNarrate((n) => !n);
          }}
          type="button"
        >
          {narrate ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
          {x("Narración con voz", "Voice narration")}
        </button>
        <span className="ml-auto text-[12px] text-faint">{x("Recreación educativa de la consola de AWS", "Educational recreation of the AWS console")}</span>
      </div>
    </div>
  );
}
