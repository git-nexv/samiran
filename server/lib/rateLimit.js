/**
 * Tiny in-memory fixed-window rate limiter (per IP). Good enough for a single server instance;
 * swap for Redis-backed limiting if you run several instances.
 */
/**
 * @param {object} o
 * @param {boolean} [o.refundOnError] give the request back when the response is an error (>= 400),
 *   so only successful requests use up the quota (used for the daily image limit).
 */
export function rateLimit({ windowMs, max, message, refundOnError = false }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, v] of hits) if (v.reset <= now) hits.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    const remaining = Math.max(0, max - entry.count);
    res.locals.rateLimitRemaining = remaining;
    if (refundOnError) {
      const counted = entry;
      res.on('finish', () => {
        if (res.statusCode >= 400 && counted.count > 0) counted.count -= 1;
      });
    }
    if (entry.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((entry.reset - now) / 1000)));
      return res.status(429).json({ error: message });
    }
    next();
  };
}
