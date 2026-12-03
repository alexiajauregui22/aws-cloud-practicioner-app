import type { L } from "@/lib/types";

/** Términos que aparecen en el podcast y los casos; se detectan solos en el texto */
export interface Term {
  id: string;
  term: string;
  match: RegExp;
  def: L;
  service?: string;
}

const g = (id: string, term: string, match: RegExp, es: string, en: string, service?: string): Term => ({ id, term, match, def: { es, en }, service });

export const GLOSSARY: Term[] = [
  g("gbs", "GB-segundo / GB-second", /GB-s(egundo|econd)?s?\b|GB-s\b/i, "Unidad de cobro de Lambda: memoria asignada en GB × segundos de ejecución. 512 MB durante 2 s = 1 GB-s.", "Lambda's billing unit: allocated memory in GB × seconds of run time. 512 MB for 2 s = 1 GB-s.", "lambda"),
  g("per-second", "Cobro por segundo / Per-second billing", /por segundo|per[- ]second/i, "Pagas cada segundo de uso, pero con un mínimo por inicio: EC2 60 s, Fargate 1 min (Windows 5), RDS 10 min.", "You pay each second used, with a minimum per start: EC2 60 s, Fargate 1 min (Windows 5), RDS 10 min."),
  g("minimum", "Cobro mínimo / Minimum charge", /m[ií]nimo de|minimum/i, "Aunque uses menos, se cobra el mínimo: 60 s en EC2, 10 min en RDS, 30/90/180 días en clases de S3.", "Even if you use less, the minimum is billed: 60 s on EC2, 10 min on RDS, 30/90/180 days for S3 classes."),
  g("free-tier", "Free Tier", /free tier|capa gratuita|always free|plan gratuito|free plan/i, "Desde el 15/07/2025 las cuentas nuevas reciben créditos (hasta $200) y un plan gratuito de 6 meses. Algunas ofertas son 'always free', como Lambda.", "Since 07/15/2025 new accounts get credits (up to $200) and a 6-month free plan. Some offers are 'always free', like Lambda."),
  g("on-demand", "On-Demand", /on-demand/i, "Pagas por uso, sin compromiso. Ideal para cargas cortas, impredecibles o que no pueden interrumpirse.", "Pay as you go, no commitment. Ideal for short, unpredictable or non-interruptible workloads.", "ec2"),
  g("spot", "Spot", /\bspot\b/i, "Capacidad sobrante de EC2 con hasta 90% de descuento; AWS puede recuperarla con 2 minutos de aviso.", "Spare EC2 capacity at up to 90% off; AWS can reclaim it with a 2-minute notice.", "ec2"),
  g("ri", "Reserved Instances", /reserved instances?|instancias reservadas|\bRI\b/i, "Descuento (hasta 72%) por comprometer una configuración de instancia por 1 o 3 años. Standard o Convertible.", "Discount (up to 72%) for committing to an instance configuration for 1 or 3 years. Standard or Convertible.", "ec2"),
  g("sp", "Savings Plans", /savings plans?/i, "Compromiso de gasto en $/hora por 1 o 3 años. Compute SP cubre EC2, Fargate y Lambda en cualquier región.", "A $/hour spend commitment for 1 or 3 years. Compute SP covers EC2, Fargate and Lambda in any Region.", "savingsplans"),
  g("dedicated", "Dedicated Hosts", /dedicated host/i, "Un servidor físico solo para ti; sirve para licencias por socket o núcleo (BYOL) y cumplimiento.", "A physical server just for you; for per-socket or per-core licenses (BYOL) and compliance.", "ec2"),
  g("transfer", "Transferencia de datos / Data transfer", /transferencia|data transfer|salida a internet|egress/i, "Entrar a AWS es gratis; salir a internet, entre regiones y entre AZ se cobra por GB.", "Data in is free; out to the internet, between Regions and between AZs is charged per GB."),
  g("s3-ia", "S3 Standard-IA", /standard-ia|one zone-ia/i, "Acceso poco frecuente pero inmediato. Mínimo 30 días y 128 KB por objeto; cobra por recuperación.", "Infrequent but instant access. 30-day and 128 KB per-object minimums; charges per retrieval.", "s3"),
  g("glacier", "S3 Glacier", /glacier|deep archive/i, "Archivo barato. Instant Retrieval (ms, 90 días), Flexible Retrieval (minutos a 12 h, 90 días), Deep Archive (hasta 48 h, 180 días).", "Cheap archive. Instant Retrieval (ms, 90 days), Flexible Retrieval (minutes to 12 h, 90 days), Deep Archive (up to 48 h, 180 days).", "glacier"),
  g("intelligent", "S3 Intelligent-Tiering", /intelligent-tiering/i, "Mueve objetos solos entre niveles según el acceso; sin cargos de recuperación, con una pequeña tarifa de monitoreo.", "Moves objects automatically between tiers based on access; no retrieval fees, small monitoring fee.", "s3"),
  g("budgets", "AWS Budgets", /budgets?|presupuesto/i, "Alertas cuando el gasto real o pronosticado supera un umbral; puede ejecutar acciones.", "Alerts when actual or forecasted spend crosses a threshold; can run actions.", "budgets"),
  g("ce", "Cost Explorer", /cost explorer/i, "Gráficos y pronóstico del gasto por servicio, cuenta, región o etiqueta.", "Charts and forecasts of spend by service, account, Region or tag.", "costexplorer"),
  g("cur", "Cost and Usage Report", /cost and usage report|\bCUR\b|data exports/i, "El detalle más granular de costos (por hora y recurso), entregado a S3 para analizar con Athena o QuickSight.", "The most granular cost detail (hourly, per resource), delivered to S3 for Athena or QuickSight.", "cur"),
  g("calculator", "Pricing Calculator", /pricing calculator|calculadora de precios/i, "Estima el costo de una arquitectura antes de construirla.", "Estimates an architecture's cost before you build it."),
  g("tags", "Etiquetas de costos / Cost allocation tags", /etiqueta|cost allocation tag|\btags?\b/i, "Pares clave-valor en recursos; activadas en Billing permiten repartir costos por proyecto o área.", "Key-value pairs on resources; activated in Billing they split costs by project or team."),
  g("org", "AWS Organizations", /organizations|facturaci[oó]n consolidada|consolidated billing/i, "Varias cuentas con una factura, descuentos por volumen combinados y SCP.", "Multiple accounts with one bill, combined volume discounts and SCPs.", "organizations"),
  g("scp", "SCP", /\bSCPs?\b|service control polic/i, "Política de Organizations que limita el máximo permitido en cuentas u OU. No otorga permisos.", "An Organizations policy that caps what's allowed in accounts or OUs. It doesn't grant permissions.", "organizations"),
  g("support", "Planes de soporte / Support plans", /business support\+|enterprise support|unified operations|plan de soporte|support plan|enterprise on-ramp/i, "2026: Basic (gratis), Business Support+ (desde $29/mes, crítico 30 min), Enterprise (15 min), Unified Operations (5 min). Los planes anteriores terminan el 1/1/2027.", "2026: Basic (free), Business Support+ (from $29/month, critical 30 min), Enterprise (15 min), Unified Operations (5 min). Older plans end 1/1/2027.", "support"),
  g("tam", "TAM", /\bTAM\b|technical account manager/i, "Technical Account Manager: experto asignado a tu cuenta en los planes Enterprise.", "Technical Account Manager: an expert assigned to your account on Enterprise plans."),
  g("ta", "Trusted Advisor", /trusted advisor/i, "Revisa tu cuenta en costo, rendimiento, seguridad, tolerancia a fallos, límites y excelencia operativa.", "Checks your account for cost, performance, security, fault tolerance, limits and operational excellence.", "trustedadvisor"),
  g("shared", "Responsabilidad compartida / Shared responsibility", /responsabilidad compartida|shared responsibility|seguridad DE la nube|seguridad EN la nube|security OF the cloud|security IN the cloud/i, "AWS protege la nube (hardware, instalaciones, red global). Tú proteges lo que pones en ella (datos, IAM, configuración, SO en EC2).", "AWS secures the cloud (hardware, facilities, global network). You secure what you put in it (data, IAM, configuration, OS on EC2)."),
  g("iam", "IAM", /\bIAM\b/, "Identidades y permisos: usuarios, grupos, roles y políticas. Global y sin costo.", "Identities and permissions: users, groups, roles and policies. Global and free.", "iam"),
  g("role", "Rol IAM / IAM role", /\brol(es)?\b|\broles?\b/i, "Identidad con credenciales temporales que asume un servicio, una aplicación o otra cuenta.", "An identity with temporary credentials assumed by a service, an app or another account.", "iam"),
  g("mfa", "MFA", /\bMFA\b/, "Segundo factor de autenticación. Obligatorio en la práctica para el usuario raíz.", "A second authentication factor. In practice, mandatory for the root user.", "iam"),
  g("root", "Usuario raíz / Root user", /usuario ra[ií]z|root user|\broot\b/i, "La identidad que crea la cuenta; acceso total. Se protege con MFA y no se usa a diario.", "The identity that created the account; full access. Protect it with MFA and don't use it daily."),
  g("least", "Mínimo privilegio / Least privilege", /m[ií]nimo privilegio|least privilege/i, "Dar solo los permisos necesarios para la tarea, nada más.", "Grant only the permissions needed for the task, nothing more."),
  g("kms", "AWS KMS", /\bKMS\b/, "Crea y controla claves de cifrado, integrado con casi todos los servicios. Cada uso queda en CloudTrail.", "Creates and controls encryption keys, integrated with nearly every service. Each use is logged in CloudTrail.", "kms"),
  g("hsm", "CloudHSM", /cloudhsm|\bHSM\b/i, "Módulo de hardware dedicado (un solo inquilino) para tus claves, bajo tu control exclusivo.", "A dedicated (single-tenant) hardware module for your keys, under your exclusive control.", "cloudhsm"),
  g("cloudtrail", "CloudTrail", /cloudtrail/i, "Registro de cada llamada a la API: quién, qué, cuándo y desde dónde. Auditoría.", "A log of every API call: who, what, when and from where. Auditing.", "cloudtrail"),
  g("config", "AWS Config", /aws config|\bConfig\b/, "Historial de configuración de recursos y evaluación de reglas de cumplimiento.", "Resource configuration history and compliance rule evaluation.", "config"),
  g("guardduty", "GuardDuty", /guardduty/i, "Detección de amenazas con ML sobre CloudTrail, VPC Flow Logs y DNS.", "ML threat detection over CloudTrail, VPC Flow Logs and DNS.", "guardduty"),
  g("inspector", "Inspector", /inspector/i, "Escaneo automático de vulnerabilidades (CVE) en EC2, imágenes de contenedor y Lambda.", "Automated vulnerability (CVE) scanning for EC2, container images and Lambda.", "inspector"),
  g("macie", "Macie", /macie/i, "Descubre datos sensibles (PII) en S3.", "Discovers sensitive data (PII) in S3.", "macie"),
  g("detective", "Detective", /detective/i, "Investiga el origen de un hallazgo de seguridad con gráficos de comportamiento.", "Investigates the root cause of a security finding with behavior graphs.", "detective"),
  g("securityhub", "Security Hub", /security hub/i, "Vista central de hallazgos de seguridad y puntuación por estándares.", "A central view of security findings and scoring against standards.", "securityhub"),
  g("shield", "Shield", /\bshield\b/i, "Protección DDoS. Standard: gratis y automático. Advanced: de pago, con equipo de respuesta y protección de costos.", "DDoS protection. Standard: free and automatic. Advanced: paid, with a response team and cost protection.", "shield"),
  g("waf", "WAF", /\bWAF\b/, "Firewall de aplicaciones web: filtra solicitudes HTTP (inyección SQL, XSS, bots, países).", "Web application firewall: filters HTTP requests (SQL injection, XSS, bots, countries).", "waf"),
  g("artifact", "Artifact", /artifact/i, "Portal para descargar informes de cumplimiento de AWS (SOC, ISO, PCI) y aceptar acuerdos.", "Portal to download AWS compliance reports (SOC, ISO, PCI) and accept agreements.", "artifact"),
  g("sg", "Security group", /security groups?|grupo de seguridad/i, "Firewall a nivel de instancia, stateful, solo reglas de permitir.", "Instance-level firewall, stateful, allow rules only.", "vpc"),
  g("nacl", "Network ACL", /\bNACLs?\b|network acl/i, "Firewall a nivel de subred, stateless, con reglas de permitir y denegar numeradas.", "Subnet-level firewall, stateless, with numbered allow and deny rules.", "vpc"),
  g("region", "Región / Region", /\bregi[oó]n(es)?\b|\bregions?\b/i, "Área geográfica con varias zonas de disponibilidad. Se elige por latencia, cumplimiento, servicios y precio.", "A geographic area with multiple Availability Zones. Chosen by latency, compliance, services and price."),
  g("az", "Zona de disponibilidad / Availability Zone", /\bAZs?\b|zona de disponibilidad|availability zone/i, "Uno o más centros de datos aislados dentro de una región. Varias AZ = alta disponibilidad.", "One or more isolated data centers within a Region. Multiple AZs = high availability."),
  g("edge", "Edge location", /edge location|ubicaci[oó]n de borde|\bedge\b/i, "Puntos de presencia de CloudFront y Route 53 cerca de los usuarios.", "CloudFront and Route 53 points of presence near users.", "cloudfront"),
  g("multiaz", "Multi-AZ", /multi-az/i, "Copia standby en otra AZ con failover automático: disponibilidad, no rendimiento.", "A standby copy in another AZ with automatic failover: availability, not performance.", "rds"),
  g("replica", "Read replica", /r[eé]plicas? de lectura|read replicas?/i, "Copia de solo lectura para repartir consultas: rendimiento de lectura.", "A read-only copy to spread queries: read performance.", "rds"),
  g("dx", "Direct Connect", /direct connect/i, "Conexión privada y dedicada entre tu centro de datos y AWS, sin pasar por internet.", "A private, dedicated connection between your data center and AWS, not over the internet.", "directconnect"),
  g("vpn", "Site-to-Site VPN", /\bVPN\b/, "Túnel cifrado por internet entre tu red y la VPC. Rápido de configurar.", "An encrypted tunnel over the internet between your network and the VPC. Quick to set up.", "vpn"),
  g("lambda-limit", "Límite de 15 minutos / 15-minute limit", /15 minutos|15 minutes/i, "Una ejecución de Lambda dura como máximo 15 minutos.", "A Lambda run lasts at most 15 minutes.", "lambda"),
  g("fargate", "Fargate", /fargate/i, "Contenedores sin administrar servidores (con ECS o EKS). Cobro por segundo de vCPU y memoria, mínimo 1 minuto.", "Containers without managing servers (with ECS or EKS). Billed per second of vCPU and memory, 1-minute minimum.", "fargate"),
  g("ebs", "EBS", /\bEBS\b/, "Disco en bloque para una instancia EC2, en una AZ. Se cobra mientras exista, aunque la instancia esté detenida.", "Block storage for an EC2 instance, in one AZ. Billed while it exists, even if the instance is stopped.", "ebs"),
  g("waf-rate", "Elasticidad / Elasticity", /elasticidad|elasticity|escalar|scale (out|in)/i, "Agregar y quitar recursos automáticamente según la demanda.", "Adding and removing resources automatically with demand.", "autoscaling"),
];

/** Términos que aparecen en un texto */
export function termsIn(text: string): Term[] {
  return GLOSSARY.filter((t) => t.match.test(text));
}
