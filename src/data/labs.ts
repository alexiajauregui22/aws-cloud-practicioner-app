import type { DomainId, L } from "@/lib/types";

export interface LabStep {
  text: L;
  /** comando equivalente con AWS CLI o CloudShell */
  cli?: string;
  /** código para pegar */
  code?: string;
}

export interface Lab {
  id: string;
  domain: DomainId;
  service: string;
  title: L;
  minutes: number;
  cost: L;
  goal: L;
  /** qué conecta con el examen */
  exam: L;
  steps: LabStep[];
  cleanup: L[];
  /** casos de refuerzo relacionados */
  cases: string[];
}

const t = (es: string, en: string): L => ({ es, en });
const s = (es: string, en: string, cli?: string, code?: string): LabStep => ({ text: { es, en }, cli, code });

export const LABS: Lab[] = [
  {
    id: "lab-account",
    domain: "billing",
    service: "budgets",
    title: t("Lab 0 · Cuenta segura y con alarma de gasto", "Lab 0 · A secure account with a spend alarm"),
    minutes: 20,
    cost: t("$0. Hazlo antes que cualquier otro laboratorio.", "$0. Do this before any other lab."),
    goal: t("Proteger el usuario raíz, crear tu usuario de trabajo y recibir un correo si el gasto pasa de $5.", "Protect the root user, create your working user and get an email if spend passes $5."),
    exam: t("Mejores prácticas del usuario raíz, MFA, mínimo privilegio y AWS Budgets.", "Root user best practices, MFA, least privilege and AWS Budgets."),
    steps: [
      s("Inicia sesión como usuario raíz y activa MFA (IAM → Dashboard → Add MFA). Usa una app autenticadora o una passkey.", "Sign in as root and enable MFA (IAM → Dashboard → Add MFA). Use an authenticator app or a passkey."),
      s("Verifica que el usuario raíz no tenga access keys (IAM → Security credentials).", "Check the root user has no access keys (IAM → Security credentials)."),
      s("Activa IAM Identity Center y crea tu usuario con el permission set AdministratorAccess (o crea un usuario IAM con MFA). Desde ahora entra con ese usuario.", "Enable IAM Identity Center and create your user with the AdministratorAccess permission set (or an IAM user with MFA). From now on sign in with that user."),
      s("Crea un presupuesto mensual de $5 con alertas al 80% real y 100% pronosticado.", "Create a $5 monthly budget with alerts at 80% actual and 100% forecasted.", 'aws budgets create-budget --account-id 123456789012 --budget \'{"BudgetName":"lab-5usd","BudgetLimit":{"Amount":"5","Unit":"USD"},"TimeUnit":"MONTHLY","BudgetType":"COST"}\' --notifications-with-subscribers \'[{"Notification":{"NotificationType":"FORECASTED","ComparisonOperator":"GREATER_THAN","Threshold":100},"Subscribers":[{"SubscriptionType":"EMAIL","Address":"tu@correo.com"}]}]\''),
      s("Abre Billing → Free Tier y anota tus créditos y la fecha de fin del plan gratuito.", "Open Billing → Free Tier and note your credits and the free plan end date."),
    ],
    cleanup: [t("Nada que borrar: deja el presupuesto activo mientras practicas.", "Nothing to delete: keep the budget active while you practice.")],
    cases: ["sec-iam-mfa", "bil-budgets", "bil-free-tier"],
  },
  {
    id: "lab-s3",
    domain: "technology",
    service: "s3",
    title: t("Lab 1 · Bucket S3 privado, versionado y con ciclo de vida", "Lab 1 · Private, versioned S3 bucket with lifecycle"),
    minutes: 25,
    cost: t("Centavos o $0 con créditos. Sube archivos pequeños.", "Cents or $0 with credits. Upload small files."),
    goal: t("Crear un bucket seguro, ver el versionado en acción y programar el paso a clases más baratas.", "Create a secure bucket, see versioning in action and schedule moves to cheaper classes."),
    exam: t("Clases de almacenamiento, mínimos de 30/90/180 días, Block Public Access, versionado y cifrado por defecto.", "Storage classes, 30/90/180-day minimums, Block Public Access, versioning and default encryption."),
    steps: [
      s("Abre CloudShell (icono de terminal arriba en la consola). Crea el bucket con un nombre único.", "Open CloudShell (terminal icon at the top of the console). Create the bucket with a unique name.", "aws s3 mb s3://lab-$(date +%s)-tunombre --region us-east-1"),
      s("Comprueba que Block Public Access está activado y activa el versionado.", "Confirm Block Public Access is on and enable versioning.", "aws s3api put-bucket-versioning --bucket NOMBRE --versioning-configuration Status=Enabled"),
      s("Sube un archivo, modifícalo y súbelo otra vez. En la consola activa 'Show versions': verás dos versiones.", "Upload a file, change it and upload again. In the console turn on 'Show versions': you'll see two versions.", "echo v1 > nota.txt && aws s3 cp nota.txt s3://NOMBRE/ && echo v2 > nota.txt && aws s3 cp nota.txt s3://NOMBRE/"),
      s("Crea una regla de ciclo de vida: a Standard-IA a los 30 días y a Glacier Deep Archive a los 180.", "Create a lifecycle rule: to Standard-IA at 30 days and to Glacier Deep Archive at 180.", 'aws s3api put-bucket-lifecycle-configuration --bucket NOMBRE --lifecycle-configuration \'{"Rules":[{"ID":"archivar","Status":"Enabled","Filter":{},"Transitions":[{"Days":30,"StorageClass":"STANDARD_IA"},{"Days":180,"StorageClass":"DEEP_ARCHIVE"}]}]}\''),
      s("Pregúntate: si borro un objeto en Deep Archive a los 20 días, ¿cuánto pago? (Respuesta: 180 días).", "Ask yourself: if I delete an object in Deep Archive after 20 days, what do I pay? (Answer: 180 days)."),
    ],
    cleanup: [t("Vacía el bucket (todas las versiones) y bórralo.", "Empty the bucket (all versions) and delete it."), t("CLI: aws s3 rb s3://NOMBRE --force (con versionado, vacíalo primero desde la consola con 'Empty').", "CLI: aws s3 rb s3://NAME --force (with versioning, empty it first from the console with 'Empty').")],
    cases: ["tec-s3"],
  },
  {
    id: "lab-lambda",
    domain: "billing",
    service: "lambda",
    title: t("Lab 2 · Lambda: mira cuánto te cobran al milisegundo", "Lab 2 · Lambda: see what you're billed to the millisecond"),
    minutes: 20,
    cost: t("$0: queda dentro del free tier permanente de Lambda.", "$0: stays within Lambda's always-free tier."),
    goal: t("Crear una función, ejecutarla y leer la línea REPORT con Billed Duration para calcular los GB-s.", "Create a function, run it and read the REPORT line with Billed Duration to calculate GB-s."),
    exam: t("Modelo de pago por uso, GB-segundos, límite de 15 minutos, roles de ejecución y CloudWatch Logs.", "Pay-per-use model, GB-seconds, 15-minute limit, execution roles and CloudWatch Logs."),
    steps: [
      s("Lambda → Create function → Author from scratch, Python, arquitectura arm64, 128 MB.", "Lambda → Create function → Author from scratch, Python, arm64 architecture, 128 MB."),
      s("Reemplaza el código por este, que espera 2 segundos, y pulsa Deploy.", "Replace the code with this one, which waits 2 seconds, and press Deploy.", undefined, "import time\n\ndef lambda_handler(event, context):\n    time.sleep(2)\n    return 'ok'"),
      s("Cambia el timeout a 10 s (Configuration → General). Ejecuta con Test.", "Change the timeout to 10 s (Configuration → General). Run it with Test."),
      s("Lee el resultado: Billed Duration ≈ 2,0xx ms. Calcula: 0.125 GB × 2 s = 0.25 GB-s.", "Read the result: Billed Duration ≈ 2,0xx ms. Calculate: 0.125 GB × 2 s = 0.25 GB-s."),
      s("Sube la memoria a 1024 MB y repite. ¿Cuántos GB-s ahora? (≈ 2 GB-s). Mira el log en CloudWatch → Log groups.", "Raise memory to 1024 MB and repeat. How many GB-s now? (≈ 2 GB-s). Check the log in CloudWatch → Log groups.", "aws lambda invoke --function-name mi-funcion out.json --log-type Tail --query LogResult --output text | base64 -d"),
    ],
    cleanup: [t("Borra la función y su log group en CloudWatch.", "Delete the function and its CloudWatch log group."), t("Borra el rol de ejecución que se creó (IAM → Roles).", "Delete the execution role that was created (IAM → Roles).")],
    cases: ["tec-lambda"],
  },
  {
    id: "lab-ec2",
    domain: "technology",
    service: "ec2",
    title: t("Lab 3 · Servidor web en EC2 con security group mínimo", "Lab 3 · Web server on EC2 with a minimal security group"),
    minutes: 30,
    cost: t("Unos centavos por hora con t3.micro o t4g.micro; cubiertos por créditos. Termina la instancia al acabar.", "A few cents an hour with t3.micro or t4g.micro; covered by credits. Terminate the instance when done."),
    goal: t("Lanzar una instancia, servir una página con user data y entender stop frente a terminate.", "Launch an instance, serve a page with user data and understand stop vs terminate."),
    exam: t("Tipos de instancia, AMI, security groups (stateful), responsabilidad del SO, cobro por segundo y EBS.", "Instance types, AMIs, security groups (stateful), OS responsibility, per-second billing and EBS."),
    steps: [
      s("EC2 → Launch instance: Amazon Linux 2023, t3.micro, sin key pair (usarás EC2 Instance Connect).", "EC2 → Launch instance: Amazon Linux 2023, t3.micro, no key pair (you'll use EC2 Instance Connect)."),
      s("Security group: HTTP 80 desde 0.0.0.0/0 y SSH 22 solo desde tu IP.", "Security group: HTTP 80 from 0.0.0.0/0 and SSH 22 from your IP only."),
      s("En Advanced details → User data pega este script, que instala un servidor web al arrancar.", "In Advanced details → User data paste this script, which installs a web server at boot.", undefined, "#!/bin/bash\ndnf install -y httpd\necho 'Hola desde EC2' > /var/www/html/index.html\nsystemctl enable --now httpd"),
      s("Abre la IP pública en el navegador. Luego quita la regla HTTP y recarga: ya no responde. Eso es el security group en acción.", "Open the public IP in a browser. Then remove the HTTP rule and reload: it no longer responds. That's the security group at work."),
      s("Detén (stop) la instancia y revisa Volumes: el volumen EBS sigue existiendo y cobrándose.", "Stop the instance and check Volumes: the EBS volume still exists and is billed.", "aws ec2 describe-volumes --query 'Volumes[].{id:VolumeId,state:State,size:Size}'"),
    ],
    cleanup: [t("Termina (terminate) la instancia; confirma que el volumen se borró.", "Terminate the instance; confirm the volume was deleted."), t("Borra el security group creado y libera cualquier Elastic IP.", "Delete the security group and release any Elastic IP.")],
    cases: ["tec-ec2", "tec-vpc"],
  },
  {
    id: "lab-role",
    domain: "security",
    service: "iam",
    title: t("Lab 4 · Rol IAM para que EC2 lea S3 sin claves", "Lab 4 · IAM role so EC2 reads S3 without keys"),
    minutes: 20,
    cost: t("Igual que el Lab 3 (reusa su instancia antes de terminarla).", "Same as Lab 3 (reuse its instance before terminating it)."),
    goal: t("Comprobar que una instancia con rol accede a S3 sin access keys y que el mínimo privilegio bloquea lo demás.", "Verify an instance with a role reaches S3 without access keys, and least privilege blocks everything else."),
    exam: t("Roles frente a usuarios, credenciales temporales, políticas administradas y denegación implícita.", "Roles vs users, temporary credentials, managed policies and implicit deny."),
    steps: [
      s("IAM → Roles → Create role → AWS service: EC2 → política AmazonS3ReadOnlyAccess.", "IAM → Roles → Create role → AWS service: EC2 → AmazonS3ReadOnlyAccess policy."),
      s("EC2 → tu instancia → Actions → Security → Modify IAM role → elige el rol.", "EC2 → your instance → Actions → Security → Modify IAM role → pick the role."),
      s("Conéctate con EC2 Instance Connect y lista tus buckets: funciona sin configurar nada.", "Connect with EC2 Instance Connect and list your buckets: it works with no setup.", "aws s3 ls"),
      s("Intenta crear un bucket: verás AccessDenied. La política solo permite leer.", "Try to create a bucket: you'll get AccessDenied. The policy only allows reads.", "aws s3 mb s3://prueba-denegada-$(date +%s)"),
    ],
    cleanup: [t("Quita el rol de la instancia y bórralo; termina la instancia.", "Detach and delete the role; terminate the instance.")],
    cases: ["sec-iam-role"],
  },
  {
    id: "lab-audit",
    domain: "security",
    service: "cloudtrail",
    title: t("Lab 5 · Detective: encuentra quién hizo qué", "Lab 5 · Detective work: find who did what"),
    minutes: 15,
    cost: t("$0: Event history es gratis (90 días).", "$0: Event history is free (90 days)."),
    goal: t("Usar CloudTrail para encontrar tus propias acciones de los labs anteriores.", "Use CloudTrail to find your own actions from previous labs."),
    exam: t("CloudTrail frente a Config frente a CloudWatch; auditoría y gobernanza.", "CloudTrail vs Config vs CloudWatch; auditing and governance."),
    steps: [
      s("CloudTrail → Event history → filtra Event name = CreateBucket. Encuentra el bucket del Lab 1.", "CloudTrail → Event history → filter Event name = CreateBucket. Find the Lab 1 bucket.", "aws cloudtrail lookup-events --lookup-attributes AttributeKey=EventName,AttributeValue=CreateBucket --max-results 5"),
      s("Abre el evento y ubica userIdentity, sourceIPAddress y eventTime.", "Open the event and locate userIdentity, sourceIPAddress and eventTime."),
      s("Busca RunInstances y TerminateInstances del Lab 3. ¿Coincide la hora con cuándo lo hiciste?", "Look for RunInstances and TerminateInstances from Lab 3. Does the time match when you did it?"),
      s("Busca ConsoleLogin: verás si el inicio de sesión usó MFA (additionalEventData → MFAUsed).", "Look for ConsoleLogin: you'll see whether sign-in used MFA (additionalEventData → MFAUsed)."),
    ],
    cleanup: [t("Nada que borrar.", "Nothing to delete.")],
    cases: ["sec-cloudtrail"],
  },
  {
    id: "lab-costs",
    domain: "billing",
    service: "costexplorer",
    title: t("Lab 6 · Estima, etiqueta y analiza costos", "Lab 6 · Estimate, tag and analyze costs"),
    minutes: 25,
    cost: t("$0. Cost Explorer en la consola no cobra.", "$0. Cost Explorer in the console is free."),
    goal: t("Hacer una estimación en Pricing Calculator, activar una etiqueta de costos y revisar el gasto real.", "Build an estimate in Pricing Calculator, activate a cost tag and review real spend."),
    exam: t("Pricing Calculator, cost allocation tags, Cost Explorer, Budgets y Savings Plans.", "Pricing Calculator, cost allocation tags, Cost Explorer, Budgets and Savings Plans."),
    steps: [
      s("En calculator.aws estima 2 instancias m7g.large 24/7 en On-Demand y luego con Compute Savings Plans 1 año. Compara el ahorro.", "On calculator.aws estimate 2 m7g.large instances 24/7 On-Demand, then with Compute Savings Plans 1 year. Compare the savings."),
      s("Etiqueta un recurso con Project = cert-lab (por ejemplo un bucket).", "Tag a resource with Project = cert-lab (for example a bucket).", "aws s3api put-bucket-tagging --bucket NOMBRE --tagging 'TagSet=[{Key=Project,Value=cert-lab}]'"),
      s("Billing → Cost allocation tags → activa Project. (Aparece hasta 24 h después de etiquetar).", "Billing → Cost allocation tags → activate Project. (It shows up to 24 h after tagging)."),
      s("Cost Explorer → agrupa por Service y luego por Tag: Project. Identifica tu servicio más caro.", "Cost Explorer → group by Service, then by Tag: Project. Identify your most expensive service."),
      s("Revisa Savings Plans → Recommendations y Trusted Advisor → Cost optimization para ver qué sugiere AWS.", "Check Savings Plans → Recommendations and Trusted Advisor → Cost optimization to see what AWS suggests."),
    ],
    cleanup: [t("Nada que borrar; puedes dejar la etiqueta activada.", "Nothing to delete; you can leave the tag activated.")],
    cases: ["bil-calculator", "bil-cost-explorer", "bil-savings", "bil-trusted-advisor"],
  },
];
