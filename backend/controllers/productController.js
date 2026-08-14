import pool from '../config/db.js';

export const getProducts = async (req, res) => {
  try {
    const { popular, limit, category } = req.query;
    let query = 'SELECT id, name, price, category, brand, image, description, rating, reviews_count, in_stock, old_price, badge, created_at FROM products';
    const params = [];
    let whereClause = '';

    if (category) {
      whereClause = ' WHERE category = $1';
      params.push(category);
    }

    if (popular === 'true') {
      // Sort by rating and review count descending for "popular"
      query += `${whereClause} ORDER BY rating DESC, reviews_count DESC`;
      if (limit) {
        query += ` LIMIT ${parseInt(limit)}`;
      }
    } else {
      query += `${whereClause} ORDER BY id`;
      if (limit) {
        query += ` LIMIT ${parseInt(limit)}`;
      }
    }

    const result = await pool.query(query, params);
    // Map fields to camelCase for frontend
    const products = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      price: row.price,
      category: row.category,
      brand: row.brand,
      image: row.image,
      description: row.description,
      rating: row.rating,
      reviews_count: row.reviews_count,
      inStock: row.in_stock,       // Map snake_case to camelCase
      old_price: row.old_price,
      badge: row.badge,
      created_at: row.created_at
    }));
    res.json(products);
  } catch (error) {
    console.error('Error in getProducts:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      'SELECT id, name, price, category, brand, image, description, rating, reviews_count, in_stock, old_price, badge, created_at FROM products WHERE id = $1',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const row = result.rows[0];
    const product = {
      id: row.id,
      name: row.name,
      price: row.price,
      category: row.category,
      brand: row.brand,
      image: row.image,
      description: row.description,
      rating: row.rating,
      reviews_count: row.reviews_count,
      inStock: row.in_stock,
      old_price: row.old_price,
      badge: row.badge,
      created_at: row.created_at
    };
    res.json(product);
  } catch (error) {
    console.error('Error in getProductById:', error);
    res.status(500).json({ error: error.message });
  }
};