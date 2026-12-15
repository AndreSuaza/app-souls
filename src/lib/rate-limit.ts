const MAX_KEYS = 20_000;

type Bucket = { count: number; resetAt: number };

// Vive en memoria: cada app corre en un solo proceso de PM2.
const buckets = new Map<string, Bucket>();

export type RateLimitRule = { key: string; limit: number; windowMs: number };

const removeExpired = (now: number) => {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
};

// Cuenta el intento en todas las reglas. Devuelve los segundos de espera si
// alguna ya está agotada, o 0 si se permite.
export function consumeRateLimit(rules: RateLimitRule[], now = Date.now()) {
  if (buckets.size >= MAX_KEYS) removeExpired(now);

  const active = rules.map((rule) => {
    const current = buckets.get(rule.key);
    return {
      rule,
      bucket:
        current && current.resetAt > now
          ? current
          : { count: 0, resetAt: now + rule.windowMs },
    };
  });

  const blocked = active.filter(({ rule, bucket }) => bucket.count >= rule.limit);
  if (blocked.length > 0) {
    const resetAt = Math.max(...blocked.map(({ bucket }) => bucket.resetAt));
    return Math.ceil((resetAt - now) / 1000);
  }

  for (const { rule, bucket } of active) {
    bucket.count += 1;
    buckets.set(rule.key, bucket);
  }
  return 0;
}

// Devuelve el intento cuando terminó bien: solo cuentan los fallos.
export function refundRateLimit(rules: RateLimitRule[]) {
  for (const { key } of rules) {
    const bucket = buckets.get(key);
    if (bucket && bucket.count > 0) bucket.count -= 1;
  }
}

// Nginx fija X-Real-IP y reemplaza lo que envíe el cliente. X-Forwarded-For no
// sirve aquí porque el cliente puede inventar sus primeros valores.
export const getClientIp = (headers: Headers) =>
  headers.get("x-real-ip")?.trim() || "desconocida";

export const rateLimitMessage = (seconds: number) => {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `Demasiados intentos. Espera ${minutes} ${minutes === 1 ? "minuto" : "minutos"} y vuelve a intentarlo.`;
};
