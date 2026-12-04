function buildPaginationMeta(page, pageSize, total) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const safeTotal = Math.max(0, Number(total) || 0);
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safePageSize);

  return {
    page: safePage,
    pageSize: safePageSize,
    total: safeTotal,
    totalPages,
  };
}

function sendSuccess(
  res,
  { data = null, message = 'OK', statusCode = 200, meta = undefined } = {}
) {
  const payload = {
    success: true,
    data,
    message,
    errors: null,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

function sendError(
  res,
  { message = 'Internal server error', statusCode = 500, errors = null, data = null } = {}
) {
  return res.status(statusCode).json({
    success: false,
    data,
    message,
    errors,
  });
}

module.exports = {
  buildPaginationMeta,
  sendSuccess,
  sendError,
};
