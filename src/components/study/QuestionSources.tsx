import { Download, RefreshCw, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { GENERATORS } from "@/data/generators";
import { parsePack, type SyncReport, syncAll, upsertPack } from "@/lib/bank";
import { formatDate } from "@/lib/dates";
import { useLang } from "@/lib/i18n";
import { actions, useStore } from "@/lib/store";

const TEMPLATE = {
  id: "mi-paquete",
  name: "Mis preguntas",
  version: "2026-11-23",
  questions: [
    {
      id: "q1",
      domain: "billing",
      level: "medium",
      topic: "b-pricing",
      q: { es: "Pregunta en español", en: "Question in English" },
      options: [
        { text: { es: "Opción correcta", en: "Correct option" }, why: { es: "Por qué es correcta", en: "Why it's right" } },
        { text: { es: "Distractor", en: "Distractor" }, why: { es: "Por qué no", en: "Why not" } },
        { text: "Opción con el mismo texto en ambos idiomas", why: "" },
      ],
      answer: [0],
      explain: { es: "Explicación general", en: "General explanation" },
      services: ["lambda"],
    },
  ],
};

export function QuestionSources() {
  const s = useStore();
  const { x } = useLang();
  const file = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<SyncReport[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const loc = useLocation();
  useEffect(() => {
    if (loc.hash === "#sources") document.getElementById("sources")?.scrollIntoView({ behavior: "smooth" });
  }, [loc.hash]);

  const sync = async () => {
    setBusy(true);
    setMsg(null);
    setReport(await syncAll());
    setBusy(false);
  };

  const addUrl = async () => {
    const u = url.trim();
    if (!/^https?:\/\//.test(u)) {
      setMsg(x("Escribe una URL que empiece con https://", "Enter a URL that starts with https://"));
      return;
    }
    if (!s.packUrls.includes(u)) actions.setPackUrls([...s.packUrls, u]);
    setUrl("");
    await sync();
  };

  const importFile = async (f: File) => {
    try {
      const { pack, errors } = parsePack(JSON.parse(await f.text()), "", f.name.replace(/\.json$/, ""));
      if (!pack.questions.length) throw new Error(errors[0]);
      upsertPack(pack);
      setMsg(
        x(
          `Importadas ${pack.questions.length} preguntas de "${pack.name}".${errors.length ? ` ${errors.length} omitidas: ${errors.slice(0, 3).join("; ")}` : ""}`,
          `Imported ${pack.questions.length} questions from "${pack.name}".${errors.length ? ` ${errors.length} skipped: ${errors.slice(0, 3).join("; ")}` : ""}`
        )
      );
    } catch (e) {
      setMsg(x(`No se pudo importar: ${(e as Error).message}`, `Couldn't import: ${(e as Error).message}`));
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "plantilla-paquete-preguntas.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const field = "w-full rounded-[12px] border border-hairline bg-abyss/60 px-4 py-3 text-[15px] text-ivory focus:border-gilt focus:outline-none";
  const total = s.packs.reduce((n, p) => n + p.questions.length, 0);

  return (
    <Panel className="mt-6 p-6 sm:p-9" id="sources">
      <h2 className="text-[26px]">{x("Fuentes de preguntas", "Question sources")}</h2>
      <p className="mt-2 max-w-[64ch] text-[15px] leading-relaxed text-mist">
        {x(
          `El banco principal tiene 1,713 preguntas estilo examen CLF-C02, en inglés como el examen real: 1,050 de CloudCertPrep (licencia MIT) y 663 escritas para esta app, sin duplicados. Además, ${GENERATORS.length} generadores crean variantes nuevas cada vez (cálculos de Lambda, EC2, RDS, S3, transferencia de datos y escenarios de servicios). También puedes añadir paquetes JSON desde una URL que tú actualices (por ejemplo un archivo en GitHub) o desde un archivo.`,
          `The main bank has 1,713 CLF-C02 exam-style questions, in English like the real exam: 1,050 from CloudCertPrep (MIT license) and 663 written for this app, with no duplicates. On top of that, ${GENERATORS.length} generators create new variants every time (Lambda, EC2, RDS, S3, data transfer and service scenarios). You can also add JSON packs from a URL you keep updated (for example a file on GitHub) or from a file.`
        )}
      </p>

      <div className="mt-6 space-y-2">
        {s.packs.length === 0 ? (
          <p className="text-[14px] text-faint">{x("Aún no hay paquetes. Pulsa Buscar actualizaciones.", "No packs yet. Press Check for updates.")}</p>
        ) : (
          s.packs.map((p) => (
            <div className="inset flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[14px] px-4 py-3" key={p.id}>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] text-ivory">{p.name}</p>
                <p className="truncate text-[12.5px] text-faint">
                  {p.questions.length} {x("preguntas", "questions")} · {p.source ? p.source.replace(/^https?:\/\//, "") : x("archivo importado", "imported file")} · {x("actualizado", "updated")}{" "}
                  {formatDate(new Date(p.fetchedAt), s.lang)}
                </p>
              </div>
              <Button aria-label={x(`Quitar ${p.name}`, `Remove ${p.name}`)} onClick={() => actions.setPacks((ps) => ps.filter((o) => o.id !== p.id))} size="sm" variant="quiet">
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))
        )}
        {s.packs.length ? (
          <p className="text-[13px] text-mist">
            {x(`${total} preguntas en paquetes.`, `${total} questions in packs.`)}
          </p>
        ) : null}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={sync}>
          <RefreshCw className={busy ? "size-4 animate-spin" : "size-4"} />
          {x("Buscar actualizaciones", "Check for updates")}
        </Button>
        <Button onClick={() => file.current?.click()} variant="ghost">
          <Upload className="size-4" />
          {x("Importar archivo JSON", "Import JSON file")}
        </Button>
        <Button onClick={downloadTemplate} variant="quiet">
          <Download className="size-4" />
          {x("Descargar plantilla", "Download template")}
        </Button>
        <input accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} ref={file} type="file" />
      </div>

      <div className="mt-6">
        <label className="mb-2 block text-[14px]" htmlFor="pack-url">
          {x("Agregar URL de paquete o índice", "Add pack or index URL")}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input className={field} id="pack-url" onChange={(e) => setUrl(e.target.value)} placeholder="https://raw.githubusercontent.com/usuario/repo/main/preguntas.json" value={url} />
          <Button disabled={busy || !url} onClick={addUrl} variant="ghost">
            {x("Agregar", "Add")}
          </Button>
        </div>
        {s.packUrls.length ? (
          <ul className="mt-3 space-y-1 text-[13px] text-mist">
            {s.packUrls.map((u) => (
              <li className="flex items-center gap-2" key={u}>
                <span className="truncate">{u}</span>
                <button className="text-faint hover:text-wine-soft" onClick={() => actions.setPackUrls(s.packUrls.filter((o) => o !== u))} type="button">
                  {x("quitar", "remove")}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {report ? (
        <ul className="mt-5 space-y-1 text-[13.5px]">
          {report.map((r) => (
            <li className={r.ok ? "text-gilt-pale" : "text-wine-soft"} key={r.url}>
              {r.ok
                ? x(`${r.name}: ${r.total} preguntas (${r.added} nuevas)`, `${r.name}: ${r.total} questions (${r.added} new)`)
                : x(`${r.url}: no se pudo leer (${r.error})`, `${r.url}: couldn't read (${r.error})`)}
            </li>
          ))}
        </ul>
      ) : null}
      {msg ? <p className="mt-4 text-[14px] text-gilt-pale">{msg}</p> : null}

      <div className="mt-8">
        <p className="mb-2 text-[14px]">{x("Días de descanso de una pregunta acertada", "Rest days for a correctly answered question")}</p>
        <Segmented
          label={x("Días de descanso", "Rest days")}
          onChange={(v) => actions.setCooldown(Number(v))}
          options={["1", "3", "7", "14"].map((v) => ({ value: v, label: v }))}
          value={String(s.cooldownDays)}
        />
        <p className="mt-2 text-[13px] text-mist">
          {x(
            "Mientras descansa no vuelve a salir; las falladas regresan al día siguiente. Si el banco se agota, la app usa variantes generadas antes de repetir.",
            "While resting it won't show up; missed ones come back the next day. If the bank runs out, the app uses generated variants before repeating."
          )}
        </p>
      </div>
    </Panel>
  );
}
