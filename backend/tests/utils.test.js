const {
  roundMoney,
  formatMoney,
  sumMoney,
  parseListQuery,
  buildPaginationMeta,
  addDays,
  isExpired,
  asyncHandler,
} = require('../src/utils');

describe('Common utilities (KE-019)', () => {
  test('rounds and formats money to 2 decimals and paginates properly', async () => {
    expect(roundMoney(19.995)).toBe(20);
    expect(formatMoney(125)).toBe('125.00');
    expect(sumMoney([100.125, 49.875])).toBe(150);

    const parsed = parseListQuery(
      { page: '2', pageSize: '500', sortBy: 'price', sortOrder: 'asc', categoryId: '3', q: 'file' },
      {
        maxPageSize: 50,
        allowedSortFields: { price: 'price', id: 'id' },
        allowedFilters: ['categoryId'],
      }
    );

    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(50);
    expect(parsed.skip).toBe(50);
    expect(parsed.orderBy).toEqual({ price: 'asc' });
    expect(parsed.filters).toEqual({ categoryId: '3' });
    expect(parsed.search).toBe('file');

    expect(buildPaginationMeta(23, 2, 10)).toEqual({
      page: 2,
      pageSize: 10,
      total: 23,
      totalPages: 3,
    });

    const futureDate = addDays(1);
    const pastDate = addDays(-1);
    expect(isExpired(futureDate)).toBe(false);
    expect(isExpired(pastDate)).toBe(true);

    const nextMock = jest.fn();
    const failingHandler = asyncHandler(async () => {
      throw new Error('boom');
    });

    failingHandler({}, {}, nextMock);
    await new Promise((resolve) => setImmediate(resolve));
    expect(nextMock).toHaveBeenCalledTimes(1);
    expect(nextMock.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(nextMock.mock.calls[0][0].message).toBe('boom');
  });

  test('throws TypeError when rounding invalid money value', () => {
    expect(() => roundMoney('not-a-number')).toThrow(TypeError);
  });
});
