/** Generador pseudoaleatorio con semilla (mulberry32): la misma semilla da la misma pregunta */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
    shuffle<T>(arr: readonly T[]): T[] {
      const out = [...arr];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

export type Rng = ReturnType<typeof rng>;

/** Semilla nueva cada vez (para que no se repitan las variantes) */
export const freshSeed = () => (Math.floor(Math.random() * 2 ** 31) ^ Date.now()) >>> 0;

/** Formato de números con separador de miles fijo, para que ES y EN muestren lo mismo */
export const num = (n: number, decimals = 0) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Dólares con la precisión necesaria: centavos o fracciones muy pequeñas */
export function usd(n: number) {
  if (n === 0) return "$0.00";
  if (Math.abs(n) >= 0.01) return `$${num(n, 2)}`;
  // valores muy pequeños: muestra 3 cifras significativas
  const digits = Math.min(10, Math.max(4, -Math.floor(Math.log10(Math.abs(n))) + 2));
  return `$${n.toFixed(digits)}`;
}
