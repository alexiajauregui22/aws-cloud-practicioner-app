/**
 * Generadores de preguntas: cada uno crea variantes infinitas con números y escenarios distintos.
 * El id de una pregunta generada es "g:<generador>:<semilla>", así se puede reconstruir
 * exactamente la misma pregunta para revisarla después.
 */
import { FACTS } from "@/data/facts";
import { num, type Rng, rng, usd } from "@/lib/rng";
import type { DomainId, L, Level, Question } from "@/lib/types";

export interface Generator {
  id: string;
  domain: DomainId;
  level: Level;
  topic: string;
  title: L;
  make: (seed: number) => Question;
}

const t = (es: string, en: string): L => ({ es, en });

interface Wrong {
  v: L | string;
  why: L;
}

/** Arma una pregunta numérica: la correcta va primero y se descartan distractores repetidos */
function build(
  gen: Omit<Generator, "make" | "title">,
  seed: number,
  q: L,
  correct: L | string,
  rightWhy: L,
  wrongs: Wrong[],
  explain: L,
  services?: string[]
): Question {
  const asL = (v: L | string): L => (typeof v === "string" ? { es: v, en: v } : v);
  // compara por valor, sin el comentario entre paréntesis, para no repetir el mismo número
  const key = (l: L) => l.en.replace(/\s*\(.*\)$/, "").trim();
  const used = new Set([key(asL(correct))]);
  const opts = [{ text: asL(correct), why: rightWhy }];
  for (const w of wrongs) {
    const l = asL(w.v);
    if (used.has(key(l)) || opts.length >= 4) continue;
    used.add(key(l));
    opts.push({ text: l, why: w.why });
  }
  return {
    id: `g:${gen.id}:${seed}`,
    domain: gen.domain,
    level: gen.level,
    topic: gen.topic,
    q,
    options: opts,
    answer: [0],
    explain,
    services,
  };
}

/* ---------- Facturación: mínimos y granularidad ---------- */

/** Duraciones de ejecución con sesgo hacia lo corto, que es donde el mínimo importa */
const shortSeconds = (r: Rng) => (r.chance(0.55) ? r.pick([5, 10, 15, 20, 30, 40, 45, 50, 59]) : r.chance(0.6) ? r.int(61, 900) : r.int(901, 7200));

const ec2Seconds: Generator = {
  id: "ec2-seconds",
  domain: "billing",
  level: "medium",
  topic: "b-pricing",
  title: t("EC2: segundos facturados", "EC2: billed seconds"),
  make(seed) {
    const r = rng(seed);
    const os = r.pick(FACTS.ec2.perSecondOs);
    const s = shortSeconds(r);
    const billed = Math.max(FACTS.ec2.minSeconds, s);
    const model = r.pick([t("On-Demand", "On-Demand"), t("Spot", "Spot"), t("On-Demand", "On-Demand")]);
    return build(
      this,
      seed,
      t(
        `Lanzas una instancia EC2 ${model.es} con ${os} y la terminas cuando lleva ${num(s)} segundos en estado running. ¿Cuántos segundos de uso se facturan?`,
        `You launch an EC2 ${model.en} instance running ${os} and terminate it after ${num(s)} seconds in the running state. How many seconds of usage are billed?`
      ),
      t(`${num(billed)} segundos`, `${num(billed)} seconds`),
      s < 60
        ? t("Correcto: cobro por segundo con un mínimo de 60 segundos.", "Correct: per-second billing with a 60-second minimum.")
        : t("Correcto: pasó el mínimo de 60 s, así que se cobra cada segundo usado.", "Correct: it passed the 60 s minimum, so every second used is billed."),
      [
        { v: t(`${num(s)} segundos`, `${num(s)} seconds`), why: t("Olvida el mínimo de 60 segundos por cada inicio.", "It ignores the 60-second minimum per start.") },
        { v: t(`${num(Math.ceil(s / 3600) * 3600)} segundos (horas completas)`, `${num(Math.ceil(s / 3600) * 3600)} seconds (full hours)`), why: t(`${os} se cobra por segundo, no por hora completa.`, `${os} is billed per second, not per full hour.`) },
        { v: t(`${num(Math.ceil(s / 60) * 60)} segundos (minutos completos)`, `${num(Math.ceil(s / 60) * 60)} seconds (full minutes)`), why: t("No redondea al minuto: después del mínimo cuenta cada segundo.", "It doesn't round to the minute: after the minimum every second counts.") },
        { v: t("60 segundos", "60 seconds"), why: t("60 s es el mínimo, no un tope.", "60 s is the minimum, not a cap.") },
        { v: t("0 segundos (menos de una hora es gratis)", "0 seconds (under an hour is free)"), why: t("No existe ese beneficio.", "No such benefit exists.") },
      ],
      t(
        `Regla: EC2 con ${FACTS.ec2.perSecondOs.join(", ")} se factura por segundo con un mínimo de 60 s cada vez que la instancia pasa a running. Aplica igual a On-Demand, Spot y Reserved. Los precios se publican por hora, pero la factura se calcula al segundo.`,
        `Rule: EC2 with ${FACTS.ec2.perSecondOs.join(", ")} is billed per second with a 60 s minimum each time the instance enters running. Same for On-Demand, Spot and Reserved. Prices are listed per hour, but the bill is calculated to the second.`
      ),
      ["ec2"]
    );
  },
};

const ec2Cost: Generator = {
  id: "ec2-cost",
  domain: "billing",
  level: "hard",
  topic: "b-pricing",
  title: t("EC2: costo de una ejecución corta", "EC2: cost of a short run"),
  make(seed) {
    const r = rng(seed);
    const rate = r.pick([0.0104, 0.0208, 0.0416, 0.0832, 0.096, 0.192, 0.384]);
    const n = r.pick([1, 10, 50, 100, 200]);
    const s = r.pick([20, 30, 45, 90, 120, 300, 1800]);
    const billed = Math.max(60, s);
    const cost = (rate / 3600) * billed * n;
    return build(
      this,
      seed,
      t(
        `Un trabajo lanza ${n} instancia${n > 1 ? "s" : ""} Linux On-Demand de $${rate}/hora, cada una corre ${s} segundos y se termina. ¿Cuál es el costo de cómputo aproximado?`,
        `A job launches ${n} Linux On-Demand instance${n > 1 ? "s" : ""} at $${rate}/hour; each runs ${s} seconds and is terminated. What is the approximate compute cost?`
      ),
      usd(cost),
      t(`Correcto: ${n} × ${billed} s × ($${rate} / 3600).`, `Correct: ${n} × ${billed} s × ($${rate} / 3600).`),
      [
        { v: usd((rate / 3600) * s * n), why: t("Usa los segundos reales sin aplicar el mínimo de 60 s.", "Uses the actual seconds without the 60 s minimum.") },
        { v: usd(rate * n * Math.ceil(s / 3600)), why: t("Cobra horas completas; Linux se cobra por segundo.", "Charges full hours; Linux is billed per second.") },
        { v: usd((rate / 60) * billed * n), why: t("Divide la tarifa por 60 en vez de 3600.", "Divides the rate by 60 instead of 3600.") },
        { v: usd((rate / 3600) * billed), why: t(`Calcula una sola instancia; son ${n}.`, `Calculates one instance; there are ${n}.`) },
      ],
      t(
        "Costo EC2 = instancias × segundos facturados × (tarifa por hora / 3600). Si cada ejecución dura menos de 60 s, se factura 60 s.",
        "EC2 cost = instances × billed seconds × (hourly rate / 3600). If a run lasts under 60 s, 60 s is billed."
      ),
      ["ec2"]
    );
  },
};

const rdsMinutes: Generator = {
  id: "rds-minutes",
  domain: "billing",
  level: "hard",
  topic: "b-pricing",
  title: t("RDS: mínimo de 10 minutos", "RDS: 10-minute minimum"),
  make(seed) {
    const r = rng(seed);
    const m = r.chance(0.6) ? r.int(1, 9) : r.int(11, 55);
    const billed = Math.max(FACTS.rds.minMinutes, m);
    const action = r.pick([t("creas una instancia de Amazon RDS", "create an Amazon RDS DB instance"), t("restauras una instancia de Amazon RDS desde un snapshot", "restore an Amazon RDS DB instance from a snapshot"), t("inicias una instancia de Amazon RDS que estaba detenida", "start a stopped Amazon RDS DB instance")]);
    return build(
      this,
      seed,
      t(
        `Para una prueba ${action.es} y la eliminas a los ${m} minutos. ¿Cuántos minutos de instancia se facturan?`,
        `For a test you ${action.en} and delete it after ${m} minutes. How many instance minutes are billed?`
      ),
      t(`${billed} minutos`, `${billed} minutes`),
      t("Correcto: RDS cobra por segundo con un mínimo de 10 minutos.", "Correct: RDS bills per second with a 10-minute minimum."),
      [
        { v: t(`${m} minutos`, `${m} minutes`), why: t("Olvida el mínimo de 10 minutos.", "Ignores the 10-minute minimum.") },
        { v: t("60 minutos", "60 minutes"), why: t("RDS ya no cobra horas completas.", "RDS no longer bills full hours.") },
        { v: t(`${Math.max(1, m)} minutos más 60 s de mínimo`, `${Math.max(1, m)} minutes plus a 60 s minimum`), why: t("El mínimo de 60 s es de EC2, no de RDS.", "The 60 s minimum is EC2's, not RDS's.") },
        { v: t("1 minuto", "1 minute"), why: t("No es la regla de RDS.", "That's not RDS's rule.") },
      ],
      t(
        "RDS: cobro por segundo, mínimo de 10 minutos cada vez que la instancia se crea, restaura o inicia, y también en cambios de configuración facturables. Compara: EC2 y Fargate tienen mínimo de 60 s.",
        "RDS: per-second billing with a 10-minute minimum each time an instance is created, restored or started, and on billable configuration changes. Compare: EC2 and Fargate have a 60 s minimum."
      ),
      ["rds"]
    );
  },
};

const fargateSeconds: Generator = {
  id: "fargate-seconds",
  domain: "billing",
  level: "medium",
  topic: "b-pricing",
  title: t("Fargate: mínimo por tarea", "Fargate: per-task minimum"),
  make(seed) {
    const r = rng(seed);
    const win = r.chance(0.3);
    const s = r.pick([15, 30, 45, 70, 120, 200, 400]);
    const min = win ? FACTS.fargate.minSecondsWindows : FACTS.fargate.minSecondsLinux;
    const billed = Math.max(min, s);
    const os = win ? t("contenedor Windows", "Windows container") : t("contenedor Linux", "Linux container");
    return build(
      this,
      seed,
      t(
        `Una tarea de AWS Fargate con un ${os.es} corre ${s} segundos (desde que descarga la imagen hasta que termina). ¿Cuántos segundos se facturan?`,
        `An AWS Fargate task with a ${os.en} runs for ${s} seconds (from image pull until it stops). How many seconds are billed?`
      ),
      t(`${num(billed)} segundos`, `${num(billed)} seconds`),
      t(`Correcto: por segundo con mínimo de ${min / 60} minuto${min > 60 ? "s" : ""}.`, `Correct: per second with a ${min / 60}-minute minimum.`),
      [
        { v: t(`${s} segundos`, `${s} seconds`), why: t("Olvida el mínimo.", "Ignores the minimum.") },
        { v: t(`${num(Math.max(win ? 60 : 300, s))} segundos`, `${num(Math.max(win ? 60 : 300, s))} seconds`), why: t(win ? "Ese es el mínimo de Linux; Windows tiene 5 minutos." : "Ese es el mínimo de Windows; Linux tiene 1 minuto.", win ? "That's the Linux minimum; Windows has 5 minutes." : "That's the Windows minimum; Linux has 1 minute.") },
        { v: t("3,600 segundos", "3,600 seconds"), why: t("Fargate no cobra horas completas.", "Fargate doesn't bill full hours.") },
        { v: t("600 segundos", "600 seconds"), why: t("10 minutos es el mínimo de RDS.", "10 minutes is the RDS minimum.") },
      ],
      t(
        "Fargate cobra vCPU, memoria y almacenamiento efímero por segundo, con mínimo de 1 minuto en Linux y 5 minutos en contenedores Windows. Compute Savings Plans también aplican a Fargate.",
        "Fargate bills vCPU, memory and ephemeral storage per second, with a 1-minute minimum on Linux and 5 minutes for Windows containers. Compute Savings Plans also apply to Fargate."
      ),
      ["fargate"]
    );
  },
};

const MEM = [128, 256, 512, 1024, 1536, 2048, 3072] as const;

const lambdaGbs: Generator = {
  id: "lambda-gbs",
  domain: "billing",
  level: "hard",
  topic: "b-pricing",
  title: t("Lambda: GB-segundos", "Lambda: GB-seconds"),
  make(seed) {
    const r = rng(seed);
    const mem = r.pick(MEM);
    const ms = r.pick([20, 50, 100, 120, 250, 500, 800, 1000, 2000]);
    const inv = r.pick([100_000, 500_000, 1_000_000, 2_000_000, 3_000_000, 10_000_000]);
    const gbs = inv * (ms / 1000) * (mem / 1024);
    return build(
      this,
      seed,
      t(
        `Una función Lambda con ${num(mem)} MB de memoria se invoca ${num(inv)} veces al mes y cada ejecución dura ${num(ms)} ms. ¿Cuántos GB-segundos consume al mes?`,
        `A Lambda function with ${num(mem)} MB of memory is invoked ${num(inv)} times a month and each run takes ${num(ms)} ms. How many GB-seconds does it use per month?`
      ),
      t(`${num(gbs)} GB-s`, `${num(gbs)} GB-s`),
      t(`Correcto: ${num(inv)} × ${ms / 1000} s × ${mem / 1024} GB.`, `Correct: ${num(inv)} × ${ms / 1000} s × ${mem / 1024} GB.`),
      [
        { v: `${num(inv * (ms / 1000) * mem)} GB-s`, why: t("Usa MB en vez de GB: hay que dividir la memoria entre 1024.", "Uses MB instead of GB: divide memory by 1024.") },
        { v: `${num(inv * ms * (mem / 1024))} GB-s`, why: t("Usa milisegundos en vez de segundos.", "Uses milliseconds instead of seconds.") },
        { v: `${num(Math.max(0, gbs - FACTS.lambda.freeGbSeconds))} GB-s`, why: t("Resta el free tier: la pregunta pide el consumo total, no lo facturable.", "Subtracts the free tier: the question asks total usage, not billable usage.") },
        { v: `${num(inv * Math.ceil(ms / 1000) * (mem / 1024))} GB-s`, why: t("Redondea cada ejecución al segundo; Lambda cobra con granularidad de 1 ms.", "Rounds each run up to the second; Lambda bills at 1 ms granularity.") },
      ],
      t(
        "GB-segundos = invocaciones × duración en segundos × memoria en GB. Lambda mide la duración en incrementos de 1 ms, y la CPU crece en proporción a la memoria que asignas.",
        "GB-seconds = invocations × duration in seconds × memory in GB. Lambda measures duration in 1 ms increments, and CPU scales with the memory you allocate."
      ),
      ["lambda"]
    );
  },
};

const lambdaCost: Generator = {
  id: "lambda-cost",
  domain: "billing",
  level: "hard",
  topic: "b-pricing",
  title: t("Lambda: factura mensual con free tier", "Lambda: monthly bill with free tier"),
  make(seed) {
    const r = rng(seed);
    const mem = r.pick([512, 1024, 1536, 2048]);
    const ms = r.pick([100, 200, 500, 1000]);
    const inv = r.pick([2_000_000, 3_000_000, 5_000_000, 8_000_000]);
    const L = FACTS.lambda;
    const gbs = inv * (ms / 1000) * (mem / 1024);
    const compute = Math.max(0, gbs - L.freeGbSeconds) * L.gbSecond;
    const reqs = (Math.max(0, inv - L.freeRequests) / 1e6) * L.perMillionRequests;
    const total = compute + reqs;
    return build(
      this,
      seed,
      t(
        `Función Lambda x86 de ${mem} MB, ${num(inv)} invocaciones al mes de ${ms} ms cada una. Precio: $${L.gbSecond} por GB-s y $${L.perMillionRequests.toFixed(2)} por millón de solicitudes; free tier mensual de 1M solicitudes y 400,000 GB-s. ¿Total del mes?`,
        `x86 Lambda function with ${mem} MB, ${num(inv)} invocations a month of ${ms} ms each. Price: $${L.gbSecond} per GB-s and $${L.perMillionRequests.toFixed(2)} per million requests; monthly free tier of 1M requests and 400,000 GB-s. Monthly total?`
      ),
      usd(total),
      t(`Correcto: cómputo ${usd(compute)} + solicitudes ${usd(reqs)}.`, `Correct: compute ${usd(compute)} + requests ${usd(reqs)}.`),
      [
        { v: usd(gbs * L.gbSecond + (inv / 1e6) * L.perMillionRequests), why: t("No descuenta el free tier, que en Lambda es permanente.", "Doesn't subtract the free tier, which is permanent for Lambda.") },
        { v: usd(compute), why: t("Olvida el cobro por solicitudes.", "Forgets the per-request charge.") },
        { v: usd(reqs), why: t("Olvida el cobro por duración (GB-s).", "Forgets the duration charge (GB-s).") },
        { v: usd(Math.max(0, inv * (ms / 1000) * mem - L.freeGbSeconds) * L.gbSecond + reqs), why: t("Multiplica por MB en vez de GB.", "Multiplies by MB instead of GB.") },
      ],
      t(
        "Factura Lambda = (GB-s − 400,000) × precio por GB-s + (solicitudes − 1M) / 1M × $0.20. El free tier de Lambda es 'always free': no vence a los 12 meses.",
        "Lambda bill = (GB-s − 400,000) × price per GB-s + (requests − 1M) / 1M × $0.20. Lambda's free tier is 'always free': it doesn't expire after 12 months."
      ),
      ["lambda"]
    );
  },
};

const lambdaSingle: Generator = {
  id: "lambda-single",
  domain: "billing",
  level: "medium",
  topic: "b-pricing",
  title: t("Lambda: ¿cuánto cuesta una ejecución?", "Lambda: what does one run cost?"),
  make(seed) {
    const r = rng(seed);
    const mem = r.pick([128, 512, 1024, 2048]);
    const s = r.pick([0.2, 1, 5, 10, 30, 60, 300]);
    const L = FACTS.lambda;
    const gbs = s * (mem / 1024);
    const cost = gbs * L.gbSecond + L.perMillionRequests / 1e6;
    const dur = s < 1 ? t(`${s * 1000} milisegundos`, `${s * 1000} milliseconds`) : t(`${s} segundos`, `${s} seconds`);
    return build(
      this,
      seed,
      t(
        `Ya gastaste el free tier del mes. Una función Lambda de ${mem} MB se ejecuta una sola vez durante ${dur.es}. Con $${L.gbSecond} por GB-s y $0.20 por millón de solicitudes, ¿cuánto cuesta esa ejecución?`,
        `You've used up this month's free tier. A ${mem} MB Lambda function runs once for ${dur.en}. At $${L.gbSecond} per GB-s and $0.20 per million requests, what does that run cost?`
      ),
      usd(cost),
      t(`Correcto: ${num(gbs, 3)} GB-s × $${L.gbSecond} + $0.0000002 de la solicitud.`, `Correct: ${num(gbs, 3)} GB-s × $${L.gbSecond} + $0.0000002 for the request.`),
      [
        { v: usd(Math.max(1, Math.ceil(s / 60)) * 60 * (mem / 1024) * L.gbSecond + 0.0000002), why: t("Redondea al minuto; Lambda cobra por milisegundo.", "Rounds up to the minute; Lambda bills per millisecond.") },
        { v: usd(s * mem * L.gbSecond), why: t("Multiplica por MB en vez de GB.", "Multiplies by MB instead of GB.") },
        { v: usd(0.2), why: t("$0.20 es el precio por un millón de solicitudes, no por una.", "$0.20 is the price per million requests, not per request.") },
        { v: usd(0), why: t("La pregunta dice que el free tier ya se agotó.", "The question says the free tier is used up.") },
      ],
      t(
        "Por eso Lambda es tan barato para tareas cortas: pagas milisegundos × memoria, más $0.0000002 por invocación. El límite de una ejecución es 15 minutos; si tu tarea dura más, piensa en Fargate, ECS, Batch o EC2.",
        "That's why Lambda is so cheap for short tasks: you pay milliseconds × memory, plus $0.0000002 per invocation. One run can last up to 15 minutes; if your task runs longer, think Fargate, ECS, Batch or EC2."
      ),
      ["lambda"]
    );
  },
};

const S3_CLASSES = ["Standard", "Standard-IA", "One Zone-IA", "Glacier Instant Retrieval", "Glacier Flexible Retrieval", "Glacier Deep Archive"] as const;

const s3MinDays: Generator = {
  id: "s3-min-days",
  domain: "billing",
  level: "medium",
  topic: "b-pricing",
  title: t("S3: duración mínima de almacenamiento", "S3: minimum storage duration"),
  make(seed) {
    const r = rng(seed);
    const cls = r.pick(S3_CLASSES);
    const min = FACTS.s3.minDays[cls];
    const d = r.pick([3, 7, 10, 15, 20, 45, 60, 100, 120, 200]);
    const billed = Math.max(min, d);
    return build(
      this,
      seed,
      t(
        `Subes un objeto de 5 GB a S3 ${cls} y lo eliminas a los ${d} días. ¿Por cuántos días de almacenamiento te cobran?`,
        `You upload a 5 GB object to S3 ${cls} and delete it after ${d} days. How many days of storage are you charged for?`
      ),
      t(`${billed} días`, `${billed} days`),
      min === 0
        ? t("Correcto: S3 Standard no tiene duración mínima.", "Correct: S3 Standard has no minimum duration.")
        : d < min
          ? t(`Correcto: ${cls} tiene un mínimo de ${min} días; pagas lo restante aunque lo borres antes.`, `Correct: ${cls} has a ${min}-day minimum; you pay the remainder even if you delete early.`)
          : t(`Correcto: ya superó el mínimo de ${min} días, así que pagas los días reales.`, `Correct: it passed the ${min}-day minimum, so you pay the actual days.`),
      [
        { v: t(`${d} días`, `${d} days`), why: t(`${cls} tiene un mínimo de ${min} días.`, `${cls} has a ${min}-day minimum.`) },
        { v: t("30 días", "30 days"), why: t("30 días es el mínimo de Standard-IA y One Zone-IA.", "30 days is the Standard-IA and One Zone-IA minimum.") },
        { v: t("90 días", "90 days"), why: t("90 días es el mínimo de Glacier Instant y Flexible Retrieval.", "90 days is the Glacier Instant and Flexible Retrieval minimum.") },
        { v: t("180 días", "180 days"), why: t("180 días es el mínimo de Glacier Deep Archive.", "180 days is the Glacier Deep Archive minimum.") },
        { v: t("0 días: borrado antes de un mes es gratis", "0 days: deleting within a month is free"), why: t("No existe ese beneficio.", "No such benefit exists.") },
      ],
      t(
        "Mínimos de S3: Standard e Intelligent-Tiering 0; Standard-IA y One Zone-IA 30 días; Glacier Instant y Flexible Retrieval 90; Glacier Deep Archive 180. Borrar, sobrescribir o mover antes del mínimo cobra el resto.",
        "S3 minimums: Standard and Intelligent-Tiering 0; Standard-IA and One Zone-IA 30 days; Glacier Instant and Flexible Retrieval 90; Glacier Deep Archive 180. Deleting, overwriting or transitioning early charges the remainder."
      ),
      ["s3", "glacier"]
    );
  },
};

const s3MinSize: Generator = {
  id: "s3-min-size",
  domain: "billing",
  level: "hard",
  topic: "b-pricing",
  title: t("S3: tamaño mínimo facturable", "S3: minimum billable size"),
  make(seed) {
    const r = rng(seed);
    const cls = r.pick(["Standard", "Standard-IA", "One Zone-IA", "Glacier Instant Retrieval"] as const);
    const kb = r.pick([4, 12, 40, 64, 100, 127, 200, 512]);
    const min = FACTS.s3.minKb[cls];
    const billed = Math.max(min, kb);
    return build(
      this,
      seed,
      t(`Guardas un objeto de ${kb} KB en S3 ${cls}. ¿Qué tamaño se factura?`, `You store a ${kb} KB object in S3 ${cls}. What size is billed?`),
      `${billed} KB`,
      min === 0
        ? t("Correcto: Standard no tiene tamaño mínimo.", "Correct: Standard has no minimum size.")
        : t(`Correcto: ${cls} cobra mínimo 128 KB por objeto.`, `Correct: ${cls} bills at least 128 KB per object.`),
      [
        { v: `${kb} KB`, why: t("Ignora el mínimo de 128 KB.", "Ignores the 128 KB minimum.") },
        { v: "128 KB", why: t("Standard no tiene mínimo; el de 128 KB es de las clases IA y Glacier Instant.", "Standard has no minimum; 128 KB applies to IA classes and Glacier Instant.") },
        { v: "1,024 KB", why: t("No existe un mínimo de 1 MB.", "There's no 1 MB minimum.") },
        { v: "40 KB", why: t("40 KB son metadatos adicionales de Glacier Flexible, no un mínimo de tamaño.", "40 KB is extra Glacier Flexible metadata, not a minimum size.") },
      ],
      t(
        "Standard-IA, One Zone-IA y Glacier Instant Retrieval cobran mínimo 128 KB por objeto. Por eso para millones de archivos pequeños suele convenir Standard o Intelligent-Tiering.",
        "Standard-IA, One Zone-IA and Glacier Instant Retrieval bill at least 128 KB per object. That's why millions of tiny files usually belong in Standard or Intelligent-Tiering."
      ),
      ["s3"]
    );
  },
};

const TRANSFERS: { es: string; en: string; charged: boolean; why: L }[] = [
  { es: "Subir datos desde internet a un bucket de S3", en: "Uploading data from the internet into an S3 bucket", charged: false, why: t("La transferencia de entrada desde internet es gratis.", "Inbound transfer from the internet is free.") },
  { es: "Descargar datos de S3 hacia usuarios en internet", en: "Downloading data from S3 to users on the internet", charged: true, why: t("La salida a internet se cobra por GB (después de la capa gratuita mensual).", "Outbound to the internet is charged per GB (after the monthly free allowance).") },
  { es: "Copiar datos de us-east-1 a eu-west-1", en: "Copying data from us-east-1 to eu-west-1", charged: true, why: t("La transferencia entre regiones se cobra.", "Inter-Region transfer is charged.") },
  { es: "Tráfico entre dos instancias EC2 en la misma AZ usando IP privada", en: "Traffic between two EC2 instances in the same AZ over private IPs", charged: false, why: t("Dentro de la misma AZ con IP privada es gratis.", "Within the same AZ over private IPs it's free.") },
  { es: "Tráfico entre instancias EC2 en distintas AZ de la misma región", en: "Traffic between EC2 instances in different AZs in the same Region", charged: true, why: t("Entre AZ se cobra por GB en cada dirección.", "Cross-AZ traffic is charged per GB in each direction.") },
  { es: "Transferencia de S3 hacia CloudFront (S3 como origen)", en: "Transfer from S3 to CloudFront (S3 as origin)", charged: false, why: t("De orígenes de AWS a CloudFront no se cobra transferencia.", "Transfer from AWS origins to CloudFront isn't charged.") },
  { es: "Entregar contenido desde CloudFront a los usuarios", en: "Delivering content from CloudFront to viewers", charged: true, why: t("CloudFront cobra la salida a usuarios (con capa gratuita mensual).", "CloudFront charges delivery to viewers (with a monthly free allowance).") },
];

const transfer: Generator = {
  id: "data-transfer",
  domain: "billing",
  level: "easy",
  topic: "b-pricing",
  title: t("Transferencia de datos: ¿se cobra?", "Data transfer: is it charged?"),
  make(seed) {
    const r = rng(seed);
    const sc = r.pick(TRANSFERS);
    const free = t("No se cobra la transferencia", "The transfer isn't charged");
    const paid = t("Se cobra por GB transferido", "It's charged per GB transferred");
    return build(
      this,
      seed,
      t(`Caso: ${sc.es}. ¿Cómo se trata la transferencia de datos?`, `Scenario: ${sc.en}. How is the data transfer charged?`),
      sc.charged ? paid : free,
      t(`Correcto. ${sc.why.es}`, `Correct. ${sc.why.en}`),
      [
        { v: sc.charged ? free : paid, why: sc.why },
        { v: t("Se cobra por hora de conexión", "It's charged per hour of connection"), why: t("La transferencia se mide en GB, no en horas.", "Transfer is metered in GB, not hours.") },
        { v: t("Depende del plan de soporte", "It depends on the Support plan"), why: t("El plan de soporte no cambia los precios de transferencia.", "The Support plan doesn't change transfer prices.") },
      ],
      t(
        "Regla rápida: entrar a AWS es gratis; salir a internet, entre regiones y entre AZ se cobra; misma AZ por IP privada y de origen AWS a CloudFront es gratis.",
        "Quick rule: data into AWS is free; out to the internet, between Regions and between AZs is charged; same AZ over private IP and AWS origin to CloudFront is free."
      ),
      ["s3", "cloudfront", "ec2"]
    );
  },
};

/* ---------- Seguridad: responsabilidad compartida ---------- */

type Who = "aws" | "customer";
const SHARED: { task: L; by: Partial<Record<"ec2" | "rds" | "lambda" | "s3" | "dynamodb", Who>> }[] = [
  { task: t("parchear el sistema operativo", "patching the operating system"), by: { ec2: "customer", rds: "aws", lambda: "aws" } },
  { task: t("parchear el motor de base de datos", "patching the database engine"), by: { rds: "aws" } },
  { task: t("configurar las reglas del security group", "configuring security group rules"), by: { ec2: "customer", rds: "customer" } },
  { task: t("la seguridad física de los centros de datos", "physical security of the data centers"), by: { ec2: "aws", rds: "aws", lambda: "aws", s3: "aws", dynamodb: "aws" } },
  { task: t("decidir si los datos se cifran y gestionar quién usa las claves", "deciding whether data is encrypted and who can use the keys"), by: { ec2: "customer", rds: "customer", s3: "customer", dynamodb: "customer", lambda: "customer" } },
  { task: t("definir los permisos IAM de quién accede", "defining the IAM permissions of who has access"), by: { ec2: "customer", rds: "customer", s3: "customer", dynamodb: "customer", lambda: "customer" } },
  { task: t("mantener el hardware y el hipervisor", "maintaining the hardware and hypervisor"), by: { ec2: "aws", rds: "aws", lambda: "aws" } },
  { task: t("el código de la función y sus dependencias", "the function code and its dependencies"), by: { lambda: "customer" } },
  { task: t("aplicar parches de seguridad al runtime administrado", "applying security patches to the managed runtime"), by: { lambda: "aws" } },
  { task: t("bloquear el acceso público al bucket", "blocking public access to the bucket"), by: { s3: "customer" } },
  { task: t("la durabilidad y replicación del almacenamiento subyacente", "durability and replication of the underlying storage"), by: { s3: "aws", dynamodb: "aws" } },
  { task: t("instalar y configurar el software de la aplicación", "installing and configuring the application software"), by: { ec2: "customer" } },
  { task: t("escalar los servidores del servicio", "scaling the service's servers"), by: { dynamodb: "aws", lambda: "aws", s3: "aws" } },
];
const SVC_NAME = { ec2: "Amazon EC2", rds: "Amazon RDS", lambda: "AWS Lambda", s3: "Amazon S3", dynamodb: "Amazon DynamoDB" } as const;

const sharedResp: Generator = {
  id: "shared",
  domain: "security",
  level: "medium",
  topic: "s-shared",
  title: t("Responsabilidad compartida por servicio", "Shared responsibility by service"),
  make(seed) {
    const r = rng(seed);
    const row = r.pick(SHARED);
    const svc = r.pick(Object.keys(row.by) as (keyof typeof SVC_NAME)[]);
    const who = row.by[svc]!;
    const aws = t("AWS", "AWS");
    const cust = t("El cliente", "The customer");
    const why =
      who === "aws"
        ? t(`En ${SVC_NAME[svc]} esto es parte de la "seguridad DE la nube" o del servicio administrado.`, `In ${SVC_NAME[svc]} this is part of security OF the cloud or of the managed service.`)
        : t(`En ${SVC_NAME[svc]} esto es "seguridad EN la nube": lo configuras tú.`, `In ${SVC_NAME[svc]} this is security IN the cloud: you configure it.`);
    return build(
      this,
      seed,
      t(`En ${SVC_NAME[svc]}, ¿quién es responsable de esta tarea: ${row.task.es}?`, `With ${SVC_NAME[svc]}, who is responsible for this task: ${row.task.en}?`),
      who === "aws" ? aws : cust,
      t(`Correcto. ${why.es}`, `Correct. ${why.en}`),
      [
        { v: who === "aws" ? cust : aws, why },
        { v: t("AWS Support, si tienes plan Enterprise", "AWS Support, if you have Enterprise"), why: t("El plan de soporte no transfiere responsabilidades de seguridad.", "A Support plan doesn't transfer security responsibilities.") },
        { v: t("El vendedor de AWS Marketplace", "The AWS Marketplace seller"), why: t("No participa en el modelo de responsabilidad compartida de este servicio.", "They're not part of this service's shared responsibility model.") },
      ],
      t(
        "Cuanto más administrado es el servicio (EC2 → RDS → Lambda/S3/DynamoDB), más tareas asume AWS. Lo que siempre es tuyo: tus datos, el cifrado que eliges, IAM y la configuración de acceso.",
        "The more managed the service (EC2 → RDS → Lambda/S3/DynamoDB), the more AWS takes on. Always yours: your data, the encryption you choose, IAM and access configuration."
      ),
      [svc]
    );
  },
};

/* ---------- IA y machine learning: escenario → servicio ---------- */

type AiId = "qbiz" | "qdev" | "bedrock" | "sagemaker" | "lex" | "polly" | "transcribe" | "translate" | "comprehend" | "rekognition" | "textract" | "kendra";

const AI: Record<AiId, { name: string; svc: string; what: L }> = {
  qbiz: { name: "Amazon Q Business", svc: "q", what: t("asistente de IA generativa que responde con los datos y documentos de la empresa, respetando permisos y citando fuentes", "generative AI assistant that answers from company data and documents, respecting permissions and citing sources") },
  qdev: { name: "Amazon Q Developer", svc: "q", what: t("asistente de IA generativa para programar y operar en AWS (IDE, consola, CLI)", "generative AI assistant for coding and operating on AWS (IDE, console, CLI)") },
  bedrock: { name: "Amazon Bedrock", svc: "bedrock", what: t("API administrada para construir tus propias apps de IA generativa con modelos fundacionales de varios proveedores", "managed API to build your own generative AI apps with foundation models from several providers") },
  sagemaker: { name: "Amazon SageMaker AI", svc: "sagemaker", what: t("plataforma para construir, entrenar y desplegar tus propios modelos de machine learning", "platform to build, train and deploy your own machine learning models") },
  lex: { name: "Amazon Lex", svc: "lex", what: t("chatbots conversacionales de voz y texto con intenciones y slots (la tecnología de Alexa)", "conversational voice and text chatbots with intents and slots (Alexa's technology)") },
  polly: { name: "Amazon Polly", svc: "polly", what: t("convierte texto en voz", "turns text into speech") },
  transcribe: { name: "Amazon Transcribe", svc: "transcribe", what: t("convierte voz en texto", "turns speech into text") },
  translate: { name: "Amazon Translate", svc: "translate", what: t("traduce texto entre idiomas", "translates text between languages") },
  comprehend: { name: "Amazon Comprehend", svc: "comprehend", what: t("analiza texto: sentimiento, entidades, frases clave, idioma y PII", "analyzes text: sentiment, entities, key phrases, language and PII") },
  rekognition: { name: "Amazon Rekognition", svc: "rekognition", what: t("analiza imágenes y video: objetos, rostros, texto y moderación", "analyzes images and video: objects, faces, text and moderation") },
  textract: { name: "Amazon Textract", svc: "textract", what: t("extrae texto, tablas y campos de formularios de documentos escaneados", "extracts text, tables and form fields from scanned documents") },
  kendra: { name: "Amazon Kendra", svc: "kendra", what: t("buscador empresarial inteligente que devuelve los documentos y pasajes más relevantes", "intelligent enterprise search that returns the most relevant documents and passages") },
};

/** Con qué se confunde cada servicio: estos salen primero como distractores */
const AI_CONFUSED: Record<AiId, AiId[]> = {
  qbiz: ["kendra", "lex", "bedrock", "qdev"],
  qdev: ["qbiz", "bedrock", "sagemaker"],
  bedrock: ["sagemaker", "qbiz", "lex"],
  sagemaker: ["bedrock", "comprehend", "rekognition"],
  lex: ["polly", "qbiz", "transcribe", "comprehend"],
  polly: ["transcribe", "lex", "translate"],
  transcribe: ["polly", "translate", "comprehend"],
  translate: ["transcribe", "comprehend", "polly"],
  comprehend: ["kendra", "textract", "translate", "rekognition"],
  rekognition: ["textract", "comprehend", "sagemaker"],
  textract: ["rekognition", "comprehend", "kendra"],
  kendra: ["qbiz", "comprehend", "textract"],
};

const AI_SCENARIOS: { id: AiId; s: L }[] = [
  { id: "qbiz", s: t("Una empresa quiere que sus empleados hagan preguntas a un asistente de IA generativa sobre los datos y documentos internos, y que reciba respuestas con citas", "A company wants its employees to ask a generative AI assistant questions about internal data and documents and get answers with citations") },
  { id: "qbiz", s: t("Recursos Humanos quiere un chat donde el personal pregunte por las políticas de vacaciones guardadas en SharePoint y S3, sin que nadie vea documentos para los que no tiene permiso", "HR wants a chat where staff ask about vacation policies stored in SharePoint and S3, without anyone seeing documents they lack permission for") },
  { id: "qbiz", s: t("Un gerente quiere resumir y comparar informes internos conversando con un asistente listo para usar, sin construir ni entrenar nada", "A manager wants to summarize and compare internal reports by chatting with a ready-to-use assistant, without building or training anything") },
  { id: "qdev", s: t("Un equipo de desarrollo quiere sugerencias de código, explicaciones y ayuda para actualizar versiones de Java dentro de su IDE", "A development team wants code suggestions, explanations and help upgrading Java versions inside their IDE") },
  { id: "qdev", s: t("Un administrador quiere preguntar en la consola de AWS por qué falla su función y qué recursos tiene en la cuenta", "An administrator wants to ask in the AWS console why their function is failing and what resources the account has") },
  { id: "bedrock", s: t("Una startup quiere integrar en su propia app un modelo fundacional (por ejemplo Anthropic Claude o Amazon Nova) mediante API, sin administrar infraestructura ni entrenar modelos", "A startup wants to add a foundation model (for example Anthropic Claude or Amazon Nova) to its own app through an API, without managing infrastructure or training models") },
  { id: "bedrock", s: t("Un equipo construye su propio chatbot generativo y necesita bases de conocimiento (RAG) y guardrails para filtrar contenido dañino", "A team is building its own generative chatbot and needs knowledge bases (RAG) and guardrails to filter harmful content") },
  { id: "sagemaker", s: t("Los científicos de datos quieren construir, entrenar y desplegar un modelo propio para predecir qué clientes cancelarán, con control total del proceso", "Data scientists want to build, train and deploy their own model to predict which customers will churn, with full control of the process") },
  { id: "sagemaker", s: t("Una empresa necesita etiquetar datos, entrenar un modelo personalizado y exponerlo como endpoint de inferencia", "A company needs to label data, train a custom model and expose it as an inference endpoint") },
  { id: "lex", s: t("Un banco quiere un chatbot de voz y texto que entienda intenciones como 'consultar saldo' y pida los datos que faltan", "A bank wants a voice and text chatbot that understands intents like 'check balance' and asks for missing details") },
  { id: "lex", s: t("Un centro de contacto quiere un asistente virtual que reserve citas conversando con el cliente por teléfono", "A contact center wants a virtual assistant that books appointments by talking with the customer on the phone") },
  { id: "polly", s: t("Un periódico quiere ofrecer cada artículo también en audio con voz natural", "A newspaper wants to offer every article as audio with a natural voice") },
  { id: "transcribe", s: t("Un call center quiere convertir las grabaciones de llamadas en texto para revisarlas", "A call center wants to turn call recordings into text for review") },
  { id: "transcribe", s: t("Una plataforma de cursos quiere generar subtítulos automáticos a partir del audio de sus videos", "A course platform wants to generate automatic captions from its videos' audio") },
  { id: "translate", s: t("Una tienda online quiere mostrar las reseñas de productos en 10 idiomas automáticamente", "An online store wants to show product reviews in 10 languages automatically") },
  { id: "comprehend", s: t("Marketing quiere saber si las reseñas de clientes son positivas o negativas y qué marcas mencionan", "Marketing wants to know whether customer reviews are positive or negative and which brands they mention") },
  { id: "comprehend", s: t("Una aseguradora quiere detectar datos personales (PII) dentro de correos de texto antes de archivarlos", "An insurer wants to detect personal data (PII) inside text emails before archiving them") },
  { id: "rekognition", s: t("Una red social quiere detectar automáticamente imágenes inapropiadas que suben los usuarios", "A social network wants to automatically detect inappropriate images uploaded by users") },
  { id: "rekognition", s: t("Un edificio quiere verificar la identidad comparando la cara de un visitante con la foto de su documento", "A building wants to verify identity by comparing a visitor's face with their ID photo") },
  { id: "textract", s: t("Contabilidad recibe miles de facturas escaneadas y quiere extraer automáticamente totales, tablas y campos", "Accounting receives thousands of scanned invoices and wants to automatically extract totals, tables and fields") },
  { id: "kendra", s: t("Una empresa quiere un buscador interno donde los empleados escriban preguntas en lenguaje natural y reciban los documentos y pasajes más relevantes", "A company wants an internal search box where employees type natural-language questions and get the most relevant documents and passages") },
];

const aiPick: Generator = {
  id: "pick-ai",
  domain: "technology",
  level: "medium",
  topic: "t-other",
  title: t("IA y machine learning: ¿qué servicio?", "AI and machine learning: which service?"),
  make(seed) {
    const r = rng(seed);
    const sc = r.pick(AI_SCENARIOS);
    const right = AI[sc.id];
    const others = (Object.keys(AI) as AiId[]).filter((k) => k !== sc.id && !AI_CONFUSED[sc.id].includes(k));
    const distract = [...r.shuffle(AI_CONFUSED[sc.id]).slice(0, 2), ...r.shuffle([...AI_CONFUSED[sc.id].slice(2), ...others])].filter(
      (v, i, a) => a.indexOf(v) === i
    );
    return build(
      this,
      seed,
      t(`${sc.s.es}. ¿Qué servicio de AWS usa?`, `${sc.s.en}. Which AWS service should it use?`),
      right.name,
      t(`Correcto: ${right.name} ${right.what.es}.`, `Correct: ${right.name} ${right.what.en}.`),
      distract.map((d) => ({ v: AI[d].name, why: t(`${AI[d].name} ${AI[d].what.es}.`, `${AI[d].name} ${AI[d].what.en}.`) })),
      t(
        "Pista rápida: ¿usar un asistente listo con datos de la empresa? Q Business. ¿Programar? Q Developer. ¿Construir tu propia app generativa? Bedrock. ¿Entrenar tu propio modelo? SageMaker AI. ¿Chatbot con intenciones? Lex. Voz→texto Transcribe, texto→voz Polly, texto→análisis Comprehend, documentos→datos Textract, imágenes→Rekognition, buscador→Kendra.",
        "Quick tip: using a ready assistant over company data? Q Business. Coding? Q Developer. Building your own generative app? Bedrock. Training your own model? SageMaker AI. Chatbot with intents? Lex. Speech→text Transcribe, text→speech Polly, text→analysis Comprehend, documents→data Textract, images→Rekognition, search→Kendra."
      ),
      [...new Set([right.svc, ...distract.slice(0, 3).map((d) => AI[d].svc)])]
    );
  },
};

/** El banco está en inglés como el examen real: las variantes generadas también se muestran en inglés */
const toEn = (l: L): L => ({ es: l.en, en: l.en });
function englishOnly(g: Generator): Generator {
  return {
    ...g,
    make(seed) {
      const q = g.make.call(g, seed);
      return {
        ...q,
        q: toEn(q.q),
        explain: toEn(q.explain),
        options: q.options.map((o) => ({ text: toEn(o.text), why: toEn(o.why) })),
      };
    },
  };
}

export const GENERATORS: Generator[] = [
  aiPick,
  ec2Seconds,
  ec2Cost,
  rdsMinutes,
  fargateSeconds,
  lambdaGbs,
  lambdaCost,
  lambdaSingle,
  s3MinDays,
  s3MinSize,
  transfer,
  sharedResp,
].map(englishOnly);

export const GENERATOR_BY_ID: Record<string, Generator> = Object.fromEntries(GENERATORS.map((g) => [g.id, g]));

/** Reconstruye una pregunta generada a partir de su id */
export function regenerate(id: string): Question | undefined {
  const [, gid, seed] = id.split(":");
  const g = GENERATOR_BY_ID[gid];
  return g ? g.make(Number(seed)) : undefined;
}
