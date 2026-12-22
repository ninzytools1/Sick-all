export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Terjadi kesalahan pada server proxy Medipedia ID.',
  });
}
