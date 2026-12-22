const ipRequests = new Map();

export function rateLimiter({ windowMs = 60_000, max = 90 } = {}) {
  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const list = (ipRequests.get(key) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= max) {
      res.status(429).json({
        error: 'Rate limit terlampaui. Silakan coba lagi beberapa saat lagi.',
      });
      return;
    }
    list.push(now);
    ipRequests.set(key, list);
    next();
  };
}
