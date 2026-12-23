function errorHandler(error, req, res, next) {
  console.error("Request failed", { method: req.method, path: req.path, message: error.message });
  res.status(error.statusCode || 500).json({
    error: { message: error.statusCode ? error.message : "Internal server error" }
  });
}

module.exports = { errorHandler };
