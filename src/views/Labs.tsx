import { Check, Copy, MonitorPlay, ShieldAlert, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ServiceIcon } from "@/components/study/ServiceIcon";
import { Panel } from "@/components/ui/Panel";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CASE_BY_ID } from "@/data/cases";
import { DOMAIN_BY_ID } from "@/data/domains";
import { type Lab, LABS } from "@/data/labs";
import { useLang } from "@/lib/i18n";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

function CopyCli({ cmd, code }: { cmd: string; code?: boolean }) {
  const { x } = useLang();
  const [ok, setOk] = useState(false);
  return (
    <div className="group relative mt-2">
      <pre className="overflow-x-auto rounded-[10px] bg-[#0f1b2a] p-3 pr-11 font-mono text-[12px] leading-relaxed text-[#a7f3d0]">{code ? cmd : `$ ${cmd}`}</pre>
      <button
        aria-label={x("Copiar comando", "Copy command")}
        className="absolute top-2 right-2 grid size-7 place-items-center rounded-[6px] bg-white/10 text-ivory hover:bg-white/20"
        onClick={() => {
          void navigator.clipboard?.writeText(cmd);
          setOk(true);
          window.setTimeout(() => setOk(false), 1400);
        }}
        type="button"
      >
        {ok ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

function LabCard({ lab }: { lab: Lab }) {
  const s = useStore();
  const { x, tl } = useLang();
  const done = s.labs[lab.id] ?? [];
  const total = lab.steps.length + 1; // + limpieza
  const pct = done.length / total;
  return (
    <Panel className="scroll-mt-24 p-5 sm:p-8" id={lab.id}>
      <div className="flex flex-wrap items-start gap-4">
        <ServiceIcon id={lab.service} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-mist">
            {tl(DOMAIN_BY_ID[lab.domain].short)} · {lab.minutes} min
          </p>
          <h2 className="text-[28px] leading-tight">{tl(lab.title)}</h2>
          <p className="mt-2 max-w-[66ch] text-[15px] leading-relaxed text-ivory/85">{tl(lab.goal)}</p>
        </div>
        {pct === 1 ? <span className="rounded-full bg-gilt px-3 py-1 text-[12px] font-bold text-abyss">{x("Completado", "Done")}</span> : null}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="inset rounded-[12px] p-3 text-[13.5px]">
          <span className="font-semibold text-gilt">{x("Costo: ", "Cost: ")}</span>
          <span className="text-ivory/85">{tl(lab.cost)}</span>
        </div>
        <div className="inset rounded-[12px] p-3 text-[13.5px]">
          <span className="font-semibold text-gilt">{x("En el examen: ", "On the exam: ")}</span>
          <span className="text-ivory/85">{tl(lab.exam)}</span>
        </div>
      </div>

      <ProgressBar className="mt-5" label={x("Progreso del laboratorio", "Lab progress")} value={pct} />

      <ol className="mt-5 space-y-3">
        {lab.steps.map((st, k) => {
          const on = done.includes(k);
          return (
            <li className="flex gap-3" key={k}>
              <button
                aria-label={x(`Marcar paso ${k + 1}`, `Mark step ${k + 1}`)}
                aria-pressed={on}
                className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border text-[12px] font-bold", on ? "border-gilt bg-gilt text-abyss" : "border-hairline-strong text-mist hover:border-gilt")}
                onClick={() => actions.toggleLabStep(lab.id, k)}
                type="button"
              >
                {on ? <Check className="size-4" /> : k + 1}
              </button>
              <div className="min-w-0 flex-1">
                <p className={cn("text-[15px] leading-relaxed", on ? "text-mist line-through decoration-gilt/40" : "text-ivory")}>{tl(st.text)}</p>
                {st.code ? <CopyCli cmd={st.code} code /> : null}
                {st.cli ? <CopyCli cmd={st.cli} /> : null}
              </div>
            </li>
          );
        })}
        <li className="flex gap-3">
          <button
            aria-label={x("Marcar limpieza", "Mark cleanup")}
            aria-pressed={done.includes(lab.steps.length)}
            className={cn(
              "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border",
              done.includes(lab.steps.length) ? "border-gilt bg-gilt text-abyss" : "border-wine-soft/50 text-wine-soft"
            )}
            onClick={() => actions.toggleLabStep(lab.id, lab.steps.length)}
            type="button"
          >
            {done.includes(lab.steps.length) ? <Check className="size-4" /> : <Trash2 className="size-3.5" />}
          </button>
          <div className="rounded-[12px] border border-wine-soft/30 bg-wine/20 p-3 text-[14px] text-ivory/90">
            <p className="font-semibold text-wine-soft">{x("Limpieza (no te la saltes)", "Cleanup (don't skip it)")}</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {lab.cleanup.map((c, k) => (
                <li key={k}>{tl(c)}</li>
              ))}
            </ul>
          </div>
        </li>
      </ol>

      {lab.cases.length ? (
        <div className="mt-6 flex flex-wrap items-center gap-2 text-[13px] text-mist">
          <MonitorPlay className="size-4 text-gilt" />
          {x("Antes, mira:", "Watch first:")}
          {lab.cases.map((c) => (
            <Link className="rounded-full border border-hairline px-3 py-1 text-ivory hover:border-gilt" key={c} to={`/reinforce/${c}`}>
              {tl(CASE_BY_ID[c].title)}
            </Link>
          ))}
        </div>
      ) : null}
    </Panel>
  );
}

export default function Labs() {
  const { x } = useLang();
  const s = useStore();
  const loc = useLocation();
  const completed = LABS.filter((l) => (s.labs[l.id]?.length ?? 0) === l.steps.length + 1).length;

  useEffect(() => {
    const id = loc.hash.replace("#", "");
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, [loc.hash]);

  return (
    <div>
      <header className="mb-8 max-w-[68ch]">
        <h1 className="text-[44px] leading-[1.05] sm:text-[56px]">{x("Laboratorios", "Labs")}</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-mist">
          {x(
            "Para no solo memorizar: prácticas cortas en una cuenta real de AWS, con los pasos en la consola y el comando equivalente para CloudShell. Están pensadas para costar $0 o centavos con los créditos del plan gratuito, siempre que hagas la limpieza.",
            "So you don't just memorize: short exercises in a real AWS account, with console steps and the equivalent CloudShell command. They're designed to cost $0 or cents with free plan credits, as long as you do the cleanup."
          )}
        </p>
        <p className="mt-3 text-[14px] text-gilt-pale">
          {x(`${completed} de ${LABS.length} completados`, `${completed} of ${LABS.length} completed`)}
        </p>
      </header>

      <div className="mb-6 flex gap-3 rounded-[16px] border border-wine-soft/30 bg-wine/20 p-4 text-[14px] leading-relaxed text-ivory/90">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-wine-soft" />
        <p>
          {x(
            "Haz primero el Lab 0 (MFA y presupuesto con alerta). Usa la región us-east-1 para todos, no compartas tus credenciales y termina o borra lo que crees al final de cada laboratorio.",
            "Do Lab 0 first (MFA and a budget with an alert). Use us-east-1 for all of them, never share your credentials, and terminate or delete what you create at the end of each lab."
          )}
        </p>
      </div>

      <div className="space-y-6">
        {LABS.map((l) => (
          <LabCard key={l.id} lab={l} />
        ))}
      </div>
    </div>
  );
}
