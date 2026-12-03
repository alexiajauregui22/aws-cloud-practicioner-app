import { Check, ExternalLink, FlaskConical, Headphones, MonitorPlay, PlayCircle, Target } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BillingCalculator } from "@/components/reinforce/BillingCalculator";
import { ConsoleSim } from "@/components/reinforce/ConsoleSim";
import { DialoguePlayer } from "@/components/reinforce/DialoguePlayer";
import { ServiceChip, ServiceIcon } from "@/components/study/ServiceIcon";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { type Case, CASE_BY_ID, CASES, caseDialogue } from "@/data/cases";
import { DOMAIN_BY_ID } from "@/data/domains";
import { LABS } from "@/data/labs";
import { SERVICE_BY_ID } from "@/data/services";
import { useStopOnUnmount } from "@/hooks/usePlayer";
import { useLang } from "@/lib/i18n";
import { player } from "@/lib/speech";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Dom = Case["domain"];
type Tab = "video" | "facts" | "listen";

const videoSearch = (c: Case) => {
  const name = SERVICE_BY_ID[c.service]?.name ?? c.service;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} tutorial console AWS`)}`;
};

function Fact({ label, children, tone }: { label: string; children: React.ReactNode; tone?: "warn" }) {
  return (
    <div className={cn("rounded-[14px] border p-4", tone === "warn" ? "border-wine-soft/30 bg-wine/20" : "inset")}>
      <p className={cn("text-[12px] font-semibold tracking-[0.04em] uppercase", tone === "warn" ? "text-wine-soft" : "text-gilt")}>{label}</p>
      <div className="mt-1.5 text-[14.5px] leading-relaxed text-ivory/90">{children}</div>
    </div>
  );
}

function CaseDetail({ c }: { c: Case }) {
  const { x, tl } = useLang();
  const [tab, setTab] = useState<Tab>("video");
  const labs = LABS.filter((l) => l.cases.includes(c.id));
  const dialogue = useMemo(() => caseDialogue(c), [c]);

  // el componente se monta de nuevo por caso (key), solo hay que cortar la voz anterior
  useEffect(() => () => player.stop(), []);

  return (
    <Panel className="p-5 sm:p-8">
      <div className="flex flex-wrap items-start gap-4">
        <ServiceIcon id={c.service} size={48} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-mist">{tl(DOMAIN_BY_ID[c.domain].short)}</p>
          <h2 className="text-[30px] leading-tight sm:text-[34px]">{tl(c.title)}</h2>
        </div>
      </div>

      <div className="mt-6">
        <Segmented
          label={x("Formato", "Format")}
          onChange={(v) => {
            if (v !== "listen") player.stop();
            setTab(v);
            actions.seeCase(c.id);
          }}
          options={[
            { value: "video" as Tab, label: x("Video en la consola", "Console video") },
            { value: "facts" as Tab, label: x("Quién · dónde · para qué", "Who · where · why") },
            { value: "listen" as Tab, label: x("Escuchar explicación", "Listen") },
          ]}
          value={tab}
        />
      </div>

      <div className="mt-6">
        {tab === "video" ? <ConsoleSim id={c.id} service={c.service} steps={c.steps} /> : null}
        {tab === "facts" ? (
          <div className="grid gap-3 md:grid-cols-2">
            <Fact label={x("Quién lo aplica", "Who applies it")}>{tl(c.who)}</Fact>
            <Fact label={x("Dónde", "Where")}>{tl(c.where)}</Fact>
            <Fact label={x("Para qué", "What for")}>{tl(c.why)}</Fact>
            <Fact label={x("Cuándo NO", "When NOT")}>{tl(c.notWhen)}</Fact>
            <div className="md:col-span-2">
              <Fact label={x("Casos reales", "Real cases")}>
                <ul className="list-disc space-y-1 pl-5">
                  {c.when.map((w, k) => (
                    <li key={k}>{tl(w)}</li>
                  ))}
                </ul>
              </Fact>
            </div>
            <div className="md:col-span-2">
              <Fact label={x("Trampa de examen", "Exam trap")} tone="warn">
                {tl(c.trap)}
              </Fact>
            </div>
            {c.numbers?.length ? (
              <div className="md:col-span-2">
                <Fact label={x("Números que preguntan", "Numbers they ask")}>
                  <ul className="list-disc space-y-1 pl-5">
                    {c.numbers.map((n, k) => (
                      <li key={k}>{tl(n)}</li>
                    ))}
                  </ul>
                </Fact>
              </div>
            ) : null}
          </div>
        ) : null}
        {tab === "listen" ? <DialoguePlayer compact id={`case-${c.id}`} lines={dialogue} /> : null}
      </div>

      <div className="rule my-7" />

      <div className="flex flex-wrap items-center gap-2">
        {[c.service, ...(c.related ?? [])].map((s) => (
          <ServiceChip id={s} key={s} />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={`/practice?domain=${c.domain}&auto=1`}>
          <Button>
            <Target className="size-4" />
            {x("Practicar este dominio", "Practice this domain")}
          </Button>
        </Link>
        {labs.map((l) => (
          <Link key={l.id} to={`/labs#${l.id}`}>
            <Button variant="ghost">
              <FlaskConical className="size-4" />
              {tl(l.title).split("·")[0].trim()}
            </Button>
          </Link>
        ))}
        <a href={c.docs} rel="noreferrer" target="_blank">
          <Button variant="quiet">
            <ExternalLink className="size-4" />
            {x("Documentación oficial", "Official docs")}
          </Button>
        </a>
        <a href={videoSearch(c)} rel="noreferrer" target="_blank">
          <Button variant="quiet">
            <PlayCircle className="size-4" />
            {x("Videos reales en YouTube", "Real videos on YouTube")}
          </Button>
        </a>
      </div>
    </Panel>
  );
}

export default function Reinforce() {
  const s = useStore();
  const { x, tl } = useLang();
  const { id } = useParams();
  const nav = useNavigate();
  useStopOnUnmount();
  const current = id ? CASE_BY_ID[id] : undefined;
  const dom: Dom = current?.domain ?? "security";
  const list = CASES.filter((c) => c.domain === dom);
  const active = current ?? list[0];
  const seen = CASES.filter((c) => s.casesSeen[c.id]).length;

  return (
    <div>
      <header className="mb-8 max-w-[68ch]">
        <h1 className="text-[44px] leading-[1.05] sm:text-[56px]">{x("Refuerzo práctico", "Hands-on reinforcement")}</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-mist">
          {x(
            "Cada caso muestra cómo se ve en la consola, quién lo usa en una empresa, en qué situaciones, la trampa típica del examen y los números exactos que preguntan. Puedes verlo como video, leerlo o escucharlo como conversación.",
            "Each case shows how it looks in the console, who uses it in a company, in which situations, the typical exam trap and the exact numbers they ask. Watch it as a video, read it or listen to it as a conversation."
          )}
        </p>
        <p className="mt-3 text-[13.5px] text-faint">
          {x(`${seen} de ${CASES.length} casos vistos`, `${seen} of ${CASES.length} cases viewed`)} ·{" "}
          <Link className="text-gilt-pale hover:underline" to="/podcast">
            <Headphones className="mr-1 inline size-3.5" />
            {x("Podcast", "Podcast")}
          </Link>{" "}
          ·{" "}
          <Link className="text-gilt-pale hover:underline" to="/labs">
            <FlaskConical className="mr-1 inline size-3.5" />
            {x("Laboratorios", "Labs")}
          </Link>
        </p>
      </header>

      <Segmented
        label={x("Dominio", "Domain")}
        onChange={(d) => {
          nav(`/reinforce/${CASES.find((c) => c.domain === d)!.id}`, { replace: true });
        }}
        options={(["security", "technology", "billing"] as Dom[]).map((d) => ({ value: d, label: `${tl(DOMAIN_BY_ID[d].short)} ${DOMAIN_BY_ID[d].weight}%` }))}
        value={dom}
      />

      {dom === "billing" ? (
        <Panel className="mt-6 p-5 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <MonitorPlay className="size-5 text-gilt" />
            <h2 className="text-[26px]">{x("Calculadora: ¿cuánto se cobra si lo usas X segundos?", "Calculator: what's billed if you use it for X seconds?")}</h2>
          </div>
          <BillingCalculator />
        </Panel>
      ) : null}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <nav aria-label={x("Casos", "Cases")} className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
          {list.map((c) => (
            <Link
              className={cn(
                "flex min-w-[220px] items-center gap-3 rounded-[14px] border px-3 py-3 text-left transition-colors lg:min-w-0",
                active?.id === c.id ? "border-gilt/60 bg-gilt/10" : "border-hairline bg-abyss/40 hover:border-hairline-strong"
              )}
              key={c.id}
              replace
              to={`/reinforce/${c.id}`}
            >
              <ServiceIcon id={c.service} size={30} />
              <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-ivory">{tl(c.title)}</span>
              {s.casesSeen[c.id] ? <Check aria-label={x("Visto", "Viewed")} className="size-4 shrink-0 text-gilt-pale" /> : null}
            </Link>
          ))}
        </nav>
        {active ? (
          <motion.div animate={{ opacity: 1 }} initial={{ opacity: 0 }} key={active.id}>
            <CaseDetail c={active} />
          </motion.div>
        ) : null}
      </div>
    </div>
  );
}
