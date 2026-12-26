function notFound(req, res) {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
}
function errorHandler(err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    error: {
      code: err.code || "INTERNAL_ERROR",
      message: status === 500 ? "Internal server error" : err.message
    }
  });
}
module.exports = { notFound, errorHandler };
