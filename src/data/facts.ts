/**
 * Cifras de facturación que el examen pregunta de forma específica.
 * Verificadas con las páginas oficiales de AWS en noviembre de 2026.
 * Los precios cambian: si AWS publica otro valor, actualízalo aquí y
 * se actualizan los generadores de preguntas, la calculadora y el podcast.
 */
export const FACTS = {
  verifiedOn: "2026-11-23",

  ec2: {
    /** Linux, Windows, RHEL, Ubuntu y Ubuntu Pro: por segundo, mínimo 60 s */
    minSeconds: 60,
    perSecondOs: ["Amazon Linux", "Ubuntu", "Windows", "RHEL"],
    source: "https://aws.amazon.com/ec2/pricing/on-demand/",
  },
  rds: {
    /** por segundo con mínimo de 10 minutos al crear, restaurar o iniciar */
    minMinutes: 10,
    source: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_OnDemandDBInstances.html",
  },
  fargate: {
    /** por segundo, mínimo 1 minuto (Linux) y 5 minutos (contenedores Windows) */
    minSecondsLinux: 60,
    minSecondsWindows: 300,
    source: "https://aws.amazon.com/fargate/pricing/",
  },
  lambda: {
    /** precio por GB-segundo x86 en el primer tramo (US East) */
    gbSecond: 0.0000166667,
    gbSecondArm: 0.0000133334,
    /** $0.20 por millón de solicitudes */
    perMillionRequests: 0.2,
    freeRequests: 1_000_000,
    freeGbSeconds: 400_000,
    /** granularidad de cobro: 1 ms */
    granularityMs: 1,
    maxMinutes: 15,
    source: "https://aws.amazon.com/lambda/pricing/",
  },
  s3: {
    /** duración mínima de almacenamiento en días por clase */
    minDays: {
      Standard: 0,
      "Intelligent-Tiering": 0,
      "Standard-IA": 30,
      "One Zone-IA": 30,
      "Glacier Instant Retrieval": 90,
      "Glacier Flexible Retrieval": 90,
      "Glacier Deep Archive": 180,
    } as Record<string, number>,
    /** tamaño mínimo facturable en KB */
    minKb: {
      Standard: 0,
      "Standard-IA": 128,
      "One Zone-IA": 128,
      "Glacier Instant Retrieval": 128,
    } as Record<string, number>,
    source: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html",
  },
  freeTier: {
    /** cuentas creadas desde el 15 de julio de 2025 */
    changeDate: "2025-07-15",
    signupCredits: 100,
    maxCredits: 200,
    freePlanMonths: 6,
    creditsExpireMonths: 12,
    source: "https://aws.amazon.com/free/",
  },
  support: {
    /** esquema de planes anunciado en diciembre de 2025 */
    businessPlusMinUsd: 29,
    criticalResponseMin: { "Business Support+": 30, Enterprise: 15, "Unified Operations": 5 } as Record<string, number>,
    legacyEnd: "2027-01-01",
    source: "https://aws.amazon.com/premiumsupport/plans/",
  },
  discounts: {
    spotUpTo: 90,
    savingsPlansUpTo: 72,
    reservedUpTo: 72,
  },
} as const;
