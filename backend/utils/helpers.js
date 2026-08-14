export const calculateOffset = (page, limit) => {
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 12;
  const offset = (pageNum - 1) * limitNum;
  return { offset, limit: limitNum, page: pageNum };
};

export const buildProductFilterQuery = (filters) => {
  const { category, brand, minPrice, maxPrice, inStock, search, minRating } = filters;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (category && category !== 'all') {
    query += ` AND category = $${params.length + 1}`;
    params.push(category);
  }
  if (brand && brand !== 'all') {
    query += ` AND brand = $${params.length + 1}`;
    params.push(brand);
  }
  if (minPrice && !isNaN(minPrice)) {
    query += ` AND price >= $${params.length + 1}`;
    params.push(parseFloat(minPrice));
  }
  if (maxPrice && !isNaN(maxPrice)) {
    query += ` AND price <= $${params.length + 1}`;
    params.push(parseFloat(maxPrice));
  }
  if (inStock === 'true' || inStock === true) {
    query += ` AND in_stock = true`;
  } else if (inStock === 'false') {
    query += ` AND in_stock = false`;
  }
  if (search) {
    query += ` AND (name ILIKE $${params.length + 1} OR description ILIKE $${params.length + 2})`;
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }
  if (minRating && !isNaN(minRating)) {
    query += ` AND rating >= $${params.length + 1}`;
    params.push(parseFloat(minRating));
  }

  return { query, params };
};