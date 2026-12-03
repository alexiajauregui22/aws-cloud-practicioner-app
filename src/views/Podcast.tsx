import { Headphones } from "lucide-react";
import { useState } from "react";
import { DialoguePlayer, VoiceSettings } from "@/components/reinforce/DialoguePlayer";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { DOMAIN_BY_ID } from "@/data/domains";
import { EPISODES } from "@/data/podcast";
import { usePlayer, useStopOnUnmount } from "@/hooks/usePlayer";
import { useLang } from "@/lib/i18n";
import { HOSTS, player } from "@/lib/speech";
import type { DomainId } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = DomainId | "all";

export default function Podcast() {
  const { x, tl } = useLang();
  const ps = usePlayer();
  useStopOnUnmount();
  const [filter, setFilter] = useState<Filter>("all");
  const [epId, setEpId] = useState(EPISODES[0].id);
  const list = EPISODES.filter((e) => filter === "all" || e.domain === filter);
  const ep = EPISODES.find((e) => e.id === epId) ?? EPISODES[0];

  return (
    <div>
      <header className="mb-8 max-w-[68ch]">
        <h1 className="text-[44px] leading-[1.05] sm:text-[56px]">{x("Podcast", "Podcast")}</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-mist">
          {x(
            `${HOSTS.a.name} pregunta lo que preguntarías tú y ${HOSTS.b.name} responde como arquitecto de AWS, con los números exactos que trae el examen. Escúchalo en español o en inglés (cambia el idioma arriba) y mira al lado qué significa cada término mientras hablan.`,
            `${HOSTS.a.name} asks what you'd ask and ${HOSTS.b.name} answers like an AWS architect, with the exact numbers the exam uses. Listen in Spanish or English (switch language above) and see what each term means while they talk.`
          )}
        </p>
      </header>

      <Panel className="mb-6 p-5 sm:p-7">
        <p className="mb-4 text-[14px] text-ivory">{x("Voces", "Voices")}</p>
        <VoiceSettings />
      </Panel>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div>
          <Segmented
            className="mb-4"
            label={x("Dominio", "Domain")}
            onChange={setFilter}
            options={[
              { value: "all" as Filter, label: x("Todos", "All") },
              { value: "billing" as Filter, label: tl(DOMAIN_BY_ID.billing.short) },
              { value: "security" as Filter, label: tl(DOMAIN_BY_ID.security.short) },
              { value: "technology" as Filter, label: tl(DOMAIN_BY_ID.technology.short) },
            ]}
            value={filter}
          />
          <ol className="space-y-2">
            {list.map((e, k) => {
              const on = e.id === ep.id;
              const live = ps.key === `ep-${e.id}` && ps.playing;
              return (
                <li key={e.id}>
                  <button
                    className={cn("w-full rounded-[14px] border px-4 py-3 text-left transition-colors", on ? "border-gilt/60 bg-gilt/10" : "border-hairline bg-abyss/40 hover:border-hairline-strong")}
                    onClick={() => {
                      if (e.id !== ep.id) player.stop();
                      setEpId(e.id);
                    }}
                    type="button"
                  >
                    <span className="flex items-center gap-2 text-[12px] text-mist">
                      <span className="numeral text-[15px] text-gilt-pale">{String(k + 1).padStart(2, "0")}</span>
                      {tl(DOMAIN_BY_ID[e.domain].short)}
                      {live ? <Headphones className="ml-auto size-4 text-gilt-pale" /> : null}
                    </span>
                    <span className="mt-1 block text-[14.5px] leading-snug text-ivory">{tl(e.title)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <Panel className="p-5 sm:p-8">
          <p className="text-[13px] text-mist">
            {tl(DOMAIN_BY_ID[ep.domain].short)} · {ep.lines.length} {x("intervenciones", "lines")}
          </p>
          <h2 className="mt-1 text-[30px] leading-tight sm:text-[34px]">{tl(ep.title)}</h2>
          <p className="mt-2 max-w-[64ch] text-[15px] text-mist">{tl(ep.summary)}</p>
          <div className="rule my-6" />
          <DialoguePlayer id={`ep-${ep.id}`} key={ep.id} lines={ep.lines} />
        </Panel>
      </div>
    </div>
  );
}
