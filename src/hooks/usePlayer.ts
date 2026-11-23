import { useEffect, useState, useSyncExternalStore } from "react";
import { onVoicesReady, player, speechSupported, voicesFor } from "@/lib/speech";
import type { Lang } from "@/lib/types";

export function usePlayer() {
  return useSyncExternalStore(
    (cb) => player.subscribe(cb),
    () => player.state
  );
}

/** Lista de voces disponibles para el idioma, actualizada cuando el navegador las carga */
export function useVoices(lang: Lang) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => onVoicesReady(() => setVoices(voicesFor(lang))), [lang]);
  return { voices, supported: speechSupported() };
}

/** Detiene la voz al salir de la pantalla */
export function useStopOnUnmount() {
  useEffect(() => () => player.stop(), []);
}
