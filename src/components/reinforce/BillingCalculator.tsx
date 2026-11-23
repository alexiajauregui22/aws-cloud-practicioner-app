import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/Segmented";
import { FACTS } from "@/data/facts";
import { useLang } from "@/lib/i18n";
import { num, usd } from "@/lib/rng";

type Kind = "ec2" | "fargate" | "rds" | "lambda" | "s3";

function Slider({ label, value, min, max, step = 1, onChange, unit, decimals = 0 }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit: string; decimals?: number }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[13px] text-mist">
        <span>{label}</span>
        <span className="numeral text-[16px] text-ivory">
          {num(value, decimals)} {unit}
        </span>
      </span>
      <input className="mt-2 w-full accent-[#c9a227]" max={max} min={min} onChange={(e) => onChange(Number(e.target.value))} step={step} type="range" value={value} />
    </label>
  );
}

/** Muestra cómo se redondea y factura cada servicio según cuánto lo usas */
export function BillingCalculator() {
  const { x } = useLang();
  const [kind, setKind] = useState<Kind>("ec2");
  const [sec, setSec] = useState(30);
  const [rate, setRate] = useState(0.0416);
  const [win, setWin] = useState(false);
  const [min, setMin] = useState(4);
  const [mem, setMem] = useState(1024);
  const [ms, setMs] = useState(30_000);
  const [inv, setInv] = useState(1);
  const [cls, setCls] = useState("Standard-IA");
  const [days, setDays] = useState(10);
  const [kb, setKb] = useState(40);

  const out = useMemo(() => {
    const L = FACTS.lambda;
    if (kind === "ec2") {
      const billed = Math.max(FACTS.ec2.minSeconds, sec);
      return {
        billed: x(`${num(billed)} s facturados`, `${num(billed)} s billed`),
        cost: usd((rate / 3600) * billed),
        why: sec < 60 ? x(`Usaste ${sec} s, pero el mínimo por inicio es 60 s.`, `You used ${sec} s, but the minimum per start is 60 s.`) : x("Pasaste el mínimo: se cobra cada segundo.", "You passed the minimum: every second is billed."),
      };
    }
    if (kind === "fargate") {
      const m = win ? FACTS.fargate.minSecondsWindows : FACTS.fargate.minSecondsLinux;
      const billed = Math.max(m, sec);
      // 1 vCPU + 2 GB con precios de ejemplo de us-east-1
      const cost = billed * (0.000011244 + 2 * 0.000001235);
      return {
        billed: x(`${num(billed)} s facturados`, `${num(billed)} s billed`),
        cost: usd(cost),
        why: x(`Mínimo de ${m / 60} min para ${win ? "Windows" : "Linux"}. Ejemplo con 1 vCPU y 2 GB.`, `${m / 60}-min minimum for ${win ? "Windows" : "Linux"}. Example with 1 vCPU and 2 GB.`),
      };
    }
    if (kind === "rds") {
      const billed = Math.max(FACTS.rds.minMinutes, min);
      return {
        billed: x(`${billed} min facturados`, `${billed} min billed`),
        cost: usd((rate / 60) * billed),
        why: min < 10 ? x("RDS cobra mínimo 10 minutos al crear, restaurar o iniciar.", "RDS bills at least 10 minutes on create, restore or start.") : x("Pasaste el mínimo de 10 minutos.", "You passed the 10-minute minimum."),
      };
    }
    if (kind === "lambda") {
      const gbs = inv * (ms / 1000) * (mem / 1024);
      const cost = gbs * L.gbSecond + (inv / 1e6) * L.perMillionRequests;
      return {
        billed: `${num(gbs, gbs < 10 ? 3 : 0)} GB-s`,
        cost: usd(cost),
        why: x(
          `${num(inv)} × ${num(ms / 1000, 3)} s × ${num(mem / 1024, 3)} GB, sin free tier. Con free tier, los primeros 400,000 GB-s y 1M solicitudes del mes son gratis.`,
          `${num(inv)} × ${num(ms / 1000, 3)} s × ${num(mem / 1024, 3)} GB, without free tier. With the free tier, the month's first 400,000 GB-s and 1M requests are free.`
        ),
      };
    }
    const minDays = FACTS.s3.minDays[cls] ?? 0;
    const minKb = FACTS.s3.minKb[cls] ?? 0;
    return {
      billed: x(`${Math.max(minDays, days)} días × ${Math.max(minKb, kb)} KB`, `${Math.max(minDays, days)} days × ${Math.max(minKb, kb)} KB`),
      cost: "",
      why: x(
        `${cls}: mínimo ${minDays} días${minKb ? ` y ${minKb} KB por objeto` : ""}. Borrar antes del mínimo cobra los días restantes.`,
        `${cls}: ${minDays}-day minimum${minKb ? ` and ${minKb} KB per object` : ""}. Deleting before the minimum bills the remaining days.`
      ),
    };
  }, [kind, sec, rate, win, min, mem, ms, inv, cls, days, kb, x]);

  return (
    <div>
      <Segmented
        label={x("Servicio", "Service")}
        onChange={setKind}
        options={[
          { value: "ec2", label: "EC2" },
          { value: "fargate", label: "Fargate" },
          { value: "rds", label: "RDS" },
          { value: "lambda", label: "Lambda" },
          { value: "s3", label: "S3" },
        ]}
        value={kind}
      />
      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          {kind === "ec2" || kind === "fargate" ? <Slider label={x("Tiempo encendido", "Run time")} max={600} min={1} onChange={setSec} unit="s" value={sec} /> : null}
          {kind === "ec2" || kind === "rds" ? (
            <Slider label={x("Tarifa por hora", "Hourly rate")} max={1} min={0.01} decimals={4} onChange={setRate} step={0.0001} unit="$/h" value={rate} />
          ) : null}
          {kind === "fargate" ? (
            <label className="flex items-center gap-3 text-[14px]">
              <input checked={win} className="size-4 accent-[#c9a227]" onChange={(e) => setWin(e.target.checked)} type="checkbox" />
              {x("Contenedor Windows", "Windows container")}
            </label>
          ) : null}
          {kind === "rds" ? <Slider label={x("Minutos encendida", "Minutes running")} max={60} min={1} onChange={setMin} unit="min" value={min} /> : null}
          {kind === "lambda" ? (
            <>
              <Slider label={x("Memoria", "Memory")} max={10240} min={128} onChange={setMem} step={64} unit="MB" value={mem} />
              <Slider label={x("Duración por ejecución", "Duration per run")} max={900_000} min={1} onChange={setMs} unit="ms" value={ms} />
              <Slider label={x("Invocaciones", "Invocations")} max={5_000_000} min={1} onChange={setInv} step={1} unit="" value={inv} />
            </>
          ) : null}
          {kind === "s3" ? (
            <>
              <Segmented
                label={x("Clase", "Class")}
                onChange={setCls}
                options={Object.keys(FACTS.s3.minDays).map((c) => ({ value: c, label: c.replace("Glacier ", "G. ") }))}
                value={cls}
              />
              <Slider label={x("Días guardado antes de borrar", "Days stored before deleting")} max={365} min={1} onChange={setDays} unit={x("días", "days")} value={days} />
              <Slider label={x("Tamaño del objeto", "Object size")} max={1024} min={1} onChange={setKb} unit="KB" value={kb} />
            </>
          ) : null}
        </div>
        <div className="inset rounded-[16px] p-5">
          <p className="text-[12.5px] text-mist">{x("Lo que se factura", "What gets billed")}</p>
          <p className="numeral mt-1 text-[30px] leading-tight text-gilt-pale">{out.billed}</p>
          {out.cost ? (
            <>
              <p className="mt-3 text-[12.5px] text-mist">{x("Costo aproximado", "Approximate cost")}</p>
              <p className="numeral text-[26px] text-ivory">{out.cost}</p>
            </>
          ) : null}
          <p className="mt-3 text-[13.5px] leading-relaxed text-ivory/85">{out.why}</p>
          <p className="mt-3 text-[11.5px] text-faint">
            {x(`Precios de ejemplo de us-east-1, verificados el ${FACTS.verifiedOn}.`, `Sample us-east-1 prices, verified on ${FACTS.verifiedOn}.`)}
          </p>
        </div>
      </div>
    </div>
  );
}
