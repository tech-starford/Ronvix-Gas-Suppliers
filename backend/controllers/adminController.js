import pool from '../config/db.js';

// Dashboard stats
export const getStats = async (req, res) => {
  try {
    const totalProducts = await pool.query('SELECT COUNT(*) FROM products');
    const totalOrders = await pool.query('SELECT COUNT(*) FROM orders');
    const totalCustomers = await pool.query('SELECT COUNT(*) FROM users WHERE role = $1', ['user']);
    const totalRevenue = await pool.query('SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE payment_status = $1', ['paid']);

    res.json({
      totalProducts: parseInt(totalProducts.rows[0].count),
      totalOrders: parseInt(totalOrders.rows[0].count),
      totalCustomers: parseInt(totalCustomers.rows[0].count),
      totalRevenue: parseFloat(totalRevenue.rows[0].coalesce)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

// Product management
export const getAllProductsAdmin = async (req, res) => {
  try {
    const products = await pool.query('SELECT * FROM products ORDER BY id');
    res.json(products.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

export const createProduct = async (req, res) => {
  const { name, description, price, old_price, image, category, brand, in_stock, badge } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO products (name, description, price, old_price, image, category, brand, in_stock, badge)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [name, description, price, old_price, image, category, brand, in_stock, badge]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to create product' });
  }
};

export const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { name, description, price, old_price, image, category, brand, in_stock, badge } = req.body;
  try {
    const result = await pool.query(
      `UPDATE products SET 
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        price = COALESCE($3, price),
        old_price = $4,
        image = COALESCE($5, image),
        category = COALESCE($6, category),
        brand = COALESCE($7, brand),
        in_stock = COALESCE($8, in_stock),
        badge = $9,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $10 RETURNING *`,
      [name, description, price, old_price, image, category, brand, in_stock, badge, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update product' });
  }
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
};

// Order management
export const getAllOrders = async (req, res) => {
  try {
    const orders = await pool.query(
      `SELECT o.*, u.name as customer_name, u.email as customer_email,
        json_agg(json_build_object(
          'product_id', oi.product_id,
          'quantity', oi.quantity,
          'price', oi.price_at_time,
          'name', p.name
        )) as items
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      GROUP BY o.id, u.name, u.email
      ORDER BY o.created_at DESC`
    );
    res.json(orders.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

export const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const result = await pool.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
};

// User management
export const getAllUsers = async (req, res) => {
  try {
    const users = await pool.query(
      `SELECT id, name, email, phone, address, role, created_at,
        (SELECT COUNT(*) FROM orders WHERE user_id = users.id) as orders_count
       FROM users WHERE role = $1 ORDER BY id`,
      ['user']
    );
    res.json(users.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, address, role } = req.body;
  try {
    const result = await pool.query(
      `UPDATE users SET 
        name = COALESCE($1, name),
        email = COALESCE($2, email),
        phone = COALESCE($3, phone),
        address = COALESCE($4, address),
        role = COALESCE($5, role),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 RETURNING id, name, email, phone, address, role`,
      [name, email, phone, address, role, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update user' });
  }
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM users WHERE id = $1 AND role = $2 RETURNING id', [id, 'user']);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found or cannot delete admin' });
    }
    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};