/**
 * Parses and normalizes pagination, sorting, and allowed filter parameters.
 * @param {object} query - Express req.query
 * @param {object} options
 * @param {number} [options.defaultPage=1]
 * @param {number} [options.defaultPageSize=12]
 * @param {number} [options.maxPageSize=100]
 * @param {Record<string, string>} [options.allowedSortFields={}] - maps sort key -> Prisma field name
 * @param {string} [options.defaultSortBy='id']
 * @param {'asc'|'desc'} [options.defaultSortOrder='desc']
 * @param {string[]} [options.allowedFilters=[]]
 */
function parseListQuery(query = {}, options = {}) {
  const {
    defaultPage = 1,
    defaultPageSize = 12,
    maxPageSize = 100,
    allowedSortFields = {},
    defaultSortBy = 'id',
    defaultSortOrder = 'desc',
    allowedFilters = [],
  } = options;

  const rawPage = Number.parseInt(query.page, 10);
  const rawPageSize = Number.parseInt(query.pageSize, 10);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : defaultPage;
  const pageSize =
    Number.isInteger(rawPageSize) && rawPageSize > 0
      ? Math.min(rawPageSize, maxPageSize)
      : defaultPageSize;

  const skip = (page - 1) * pageSize;
  const take = pageSize;

  const sortFieldKey = typeof query.sortBy === 'string' ? query.sortBy.trim() : '';
  const prismaSortField =
    allowedSortFields[sortFieldKey] || allowedSortFields[defaultSortBy] || defaultSortBy;

  const rawOrder = typeof query.sortOrder === 'string' ? query.sortOrder.trim().toLowerCase() : '';
  const sortOrder = rawOrder === 'asc' || rawOrder === 'desc' ? rawOrder : defaultSortOrder;

  const orderBy = { [prismaSortField]: sortOrder };

  const filters = {};
  for (const key of allowedFilters) {
    if (query[key] !== undefined && query[key] !== null && String(query[key]).trim() !== '') {
      filters[key] = typeof query[key] === 'string' ? query[key].trim() : query[key];
    }
  }

  const search = typeof query.q === 'string' ? query.q.trim() : '';

  return {
    page,
    pageSize,
    skip,
    take,
    orderBy,
    filters,
    search,
  };
}

/**
 * Builds standard pagination metadata: { page, pageSize, total, totalPages }.
 * @param {number} total
 * @param {number} page
 * @param {number} pageSize
 */
function buildPaginationMeta(total, page, pageSize) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safePageSize = Math.max(1, Number(pageSize) || 1);
  const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / safePageSize);

  return {
    page,
    pageSize: safePageSize,
    total: safeTotal,
    totalPages,
  };
}

module.exports = {
  parseListQuery,
  buildPaginationMeta,
};
