# Ascend: entrenador para AWS Certified Cloud Practitioner (CLF-C02)

App local en React para prepararte para el examen CLF-C02, en español e inglés.

## Requisitos

- Node.js 20 o superior

## Cómo ejecutarla

```bash
npm install
npm run dev
```

Se abre en http://localhost:5173. Tu progreso se guarda en el navegador (localStorage); en Ajustes puedes exportarlo e importarlo.

Para una versión optimizada: `npm run build` y luego `npm run preview`.

## Qué incluye

- **4 módulos** según la guía oficial: Conceptos (24%), Seguridad (30%), Tecnología (34%), Facturación (12%). Cada uno con lecciones, trucos de examen, flashcards y práctica por niveles.
- **1,713 preguntas estilo examen CLF-C02** en inglés (1,050 de [CloudCertPrep](https://github.com/nastaso/cloudcertprep), licencia MIT, y 663 originales; ver `THIRD_PARTY_NOTICES.md`), más variantes generadas sin límite. Cada una trae una explicación de por qué la correcta lo es y por qué fallan las demás. Incluye 335 preguntas de respuesta múltiple (Select TWO/THREE).
- **Niveles Fácil, Medio y Avanzado**: Medio se desbloquea con 70% en Fácil y Avanzado con 70% en Medio (mínimo 6 respuestas).
- **Simulacros** completos (65 preguntas, 90 min) y mini (20 preguntas, 28 min) con la distribución oficial por dominio, puntaje en escala 100 a 1000 y retroalimentación realista al terminar.
- **136 flashcards**, una por cada servicio de AWS con su icono oficial de arquitectura, más conceptos clave.
- **Roadmap** de 8 fases hasta tu fecha de examen (por defecto, 20 de diciembre de 2026). Cambia la fecha en Ajustes y el plan se recalcula.
- **Seguimiento diario**: meta de actividades, racha, XP y nivel, mapa de constancia, puntaje estimado y acierto por dominio y nivel.

## Novedades: refuerzo práctico para la recta final

- **Refuerzo** (`/reinforce`): 21 casos de Seguridad, Tecnología y Facturación. Cada uno trae:
  - **Video en la consola**: recreación animada de la consola de AWS que avanza sola, resalta el control que importa y puede narrarse con voz.
  - **Quién · dónde · para qué**: quién lo aplica en una empresa, dónde está en la consola o CLI, casos reales, cuándo NO usarlo, la trampa del examen y los números exactos.
  - **Escuchar**: la misma explicación como conversación entre dos voces.
  - Enlaces a la documentación oficial, a videos reales en YouTube y al laboratorio relacionado.
  - En Facturación, una **calculadora de cobros** (EC2, Fargate, RDS, Lambda, S3) que muestra qué se factura si lo usas X segundos.
- **Podcast** (`/podcast`): 9 episodios donde Nova pregunta y Atlas explica, en español o inglés, con un panel "¿De qué hablan?" que define cada término mientras suena. Usa las voces del sistema (en Mac/iPhone, las de Apple; puedes descargar voces Siri en Ajustes > Accesibilidad > Contenido leído) y puedes elegir voz y velocidad para cada presentador.
- **Laboratorios** (`/labs`): 7 prácticas en una cuenta real con pasos de consola, comando de CloudShell, costo esperado y limpieza. Empieza por el Lab 0 (MFA y presupuesto con alerta).

## Banco de preguntas que se actualiza y no se repite

- **Generadores** (`src/data/generators`): 14 plantillas que crean variantes nuevas cada vez: segundos facturados en EC2, Fargate y RDS, GB-segundos y factura de Lambda, mínimos de duración y tamaño de S3, transferencia de datos, responsabilidad compartida por servicio y "¿qué servicio es?" con todo el catálogo. El id `g:<generador>:<semilla>` permite reconstruir la misma pregunta para revisarla.
- **Sin repetición**: primero salen las preguntas nunca vistas, luego las falladas (después de un día) y luego las acertadas que ya descansaron (3 días por defecto, configurable en Ajustes). Si se agotan, se completa con variantes generadas antes de repetir. Cerca del 30% de cada práctica y del 20% de cada simulacro son variantes generadas.
- **Banco principal**: `src/data/questions/exam-bank.json`, formato compacto `[id, dominio 0-3, tema, nivel 0-2, enunciado, opciones, respuestas, explicación, servicios]`. Respuestas múltiples (Select TWO) usan varios índices.
- **Paquetes JSON**: en Ajustes > Fuentes de preguntas puedes importar un archivo o agregar una URL (por ejemplo `https://raw.githubusercontent.com/tu-usuario/tu-repo/main/preguntas.json`) y pulsar "Buscar actualizaciones" cuando la cambies. Un paquete con el mismo `id` reemplaza la versión anterior. La URL también puede ser un índice `{ "packs": ["a.json", "b.json"] }`.
- Los paquetes extra van en `public/packs/` (índice en `public/packs/index.json`, hoy vacío). Para agregar uno, crea el archivo y su nombre en el índice.

Formato de una pregunta (el texto puede ser `"igual en ambos idiomas"` o `{ "es": "...", "en": "..." }`):

```json
{
  "id": "mi-paquete",
  "name": "Mis preguntas",
  "version": "2026-11-23",
  "questions": [
    {
      "id": "q1",
      "domain": "billing",
      "level": "medium",
      "topic": "b-pricing",
      "q": { "es": "Pregunta", "en": "Question" },
      "options": [
        { "text": { "es": "Correcta", "en": "Correct" }, "why": { "es": "Por qué", "en": "Why" } },
        { "text": "Distractor", "why": "" }
      ],
      "answer": [0],
      "explain": { "es": "Explicación", "en": "Explanation" },
      "services": ["lambda"]
    }
  ]
}
```

`domain`: concepts, security, technology o billing. `level`: easy, medium o hard. `answer` acepta varios índices para respuesta múltiple. En Ajustes puedes descargar esta plantilla.

## Cifras de facturación

Los precios y mínimos que usan la calculadora, los generadores y el podcast están en `src/data/facts.ts`, verificados con las páginas de AWS el 23 de noviembre de 2026 (fuente en cada bloque). Si AWS cambia un valor, se actualiza en un solo lugar.

## Estructura

```
src/
  assets/
    styles/        index.css (base) y theme.css (tokens de color y tipografía)
    icons/aws/     iconos oficiales de AWS Architecture Icons
  components/
    backgrounds/   Spectral Drape (fondo) y Backdrop
    kokonutui/     componentes de KokonutUI adaptados (card-flip, split-flap-text, activity-terrain)
    watermelon-ui/ componente de Watermelon UI adaptado (gauge)
    layout/        AppShell (barra lateral y navegación móvil)
    study/         QuestionCard, Flashcard, Deck, ServiceIcon
    ui/            Button, Panel, ProgressBar, Segmented
  data/
    domains.ts     dominios y lecciones
    services.ts    catálogo de servicios
    questions/     banco de preguntas por dominio
    flashcards/    tarjetas
    cases/         casos de refuerzo con pasos de consola
    generators/    generadores de preguntas con variantes
    podcast.ts     episodios de Nova y Atlas
    glossary.ts    términos que se detectan en el podcast
    labs.ts        laboratorios guiados
    facts.ts       cifras de facturación verificadas
  components/reinforce/  ConsoleSim, DialoguePlayer, BillingCalculator
  lib/             estado, banco de preguntas (bank.ts), voz (speech.ts), quiz, coach, roadmap, i18n
  views/           una vista por pantalla (incluye Reinforce, Podcast y Labs)
public/packs/      paquetes de preguntas incluidos
```

## Fondo Spectral Drape (React Bits Pro)

React Bits Pro requiere licencia. La app trae una implementación propia de respaldo, con la misma interfaz de props, para que funcione desde el primer momento. Para usar el original:

1. Copia `.env.example` a `.env.local` y coloca tu clave:
   ```
   REACTBITS_LICENSE_KEY=tu-clave
   ```
2. Los registros `@reactbits-starter` y `@reactbits-pro` ya están en `components.json` con el encabezado `Authorization`. Si la documentación de tu cuenta muestra otra URL, actualízala según https://pro.reactbits.dev/docs/installation
3. Instala el componente:
   ```bash
   npm run add:drape
   ```
   (equivale a `npx shadcn@latest add @reactbits-starter/spectral-drape-tw`)
4. En `src/components/backgrounds/Backdrop.tsx`, cambia el import por la ruta del archivo que creó el CLI. Las props ya están configuradas con la paleta.

## Paleta y tipografía

- `#0d0a1a` abismo (fondo), `#2e1a47` ciruela (superficies), `#6b1c2a` vino (errores y puntos del fondo), `#c9a227` oro (acciones), `#f0d060` oro claro (aciertos y acentos).
- Cormorant Garamond para títulos y números; Manrope para la interfaz.

## Sobre las preguntas

Las preguntas son originales, escritas a partir de la guía oficial del examen CLF-C02 y la documentación de AWS. No se incluyen preguntas reales del examen: están protegidas por el acuerdo de confidencialidad de AWS y usarlas puede invalidar tu certificación. El puntaje de los simulacros es una aproximación lineal; AWS usa un modelo de puntaje escalado que no publica.

Nota sobre soporte: en 2026 AWS anunció Business Support+ (reemplaza Developer y Business) y el paso de Enterprise On-Ramp a Enterprise, con fin de soporte de los planes anteriores el 1 de enero de 2027. La lección de soporte cubre ambos esquemas.

## Créditos y licencias

- KokonutUI (MIT): card-flip, split-flap-text, activity-terrain. https://kokonutui.com
- Watermelon UI (MIT): gauge. https://ui.watermelon.sh
- Iconos: AWS Architecture Icons, vía el paquete `aws-icons`.
- Spectral Drape es un componente de React Bits Pro; el archivo de respaldo incluido es código propio.
