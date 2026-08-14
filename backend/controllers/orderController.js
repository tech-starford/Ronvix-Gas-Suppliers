import pool from '../config/db.js';

export const createOrder = async (req, res) => {
  const { items, shipping_address, payment_method } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Validate items and calculate total
    let total = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await client.query('SELECT id, price, name FROM products WHERE id = $1', [item.product_id]);
      if (product.rows.length === 0) {
        throw new Error(`Product ${item.product_id} not found`);
      }
      const price = parseFloat(product.rows[0].price);
      const subtotal = price * item.quantity;
      total += subtotal;
      orderItems.push({
        product_id: item.product_id,
        quantity: item.quantity,
        price_at_time: price,
        name: product.rows[0].name
      });
    }

    // Insert order
    const orderResult = await client.query(
      'INSERT INTO orders (user_id, total_amount, shipping_address, payment_method) VALUES ($1, $2, $3, $4) RETURNING id',
      [req.user.id, total, shipping_address, payment_method]
    );
    const orderId = orderResult.rows[0].id;

    // Insert order items
    for (const item of orderItems) {
      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_at_time) VALUES ($1, $2, $3, $4)',
        [orderId, item.product_id, item.quantity, item.price_at_time]
      );
    }

    await client.query('COMMIT');

    // Fetch the complete order with items
    const newOrder = await client.query(
      `SELECT o.*, 
        json_agg(json_build_object(
          'product_id', oi.product_id,
          'quantity', oi.quantity,
          'price', oi.price_at_time,
          'name', p.name
        )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = $1
      GROUP BY o.id`,
      [orderId]
    );

    res.status(201).json(newOrder.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    res.status(500).json({ error: error.message || 'Failed to create order' });
  } finally {
    client.release();
  }
};

export const getOrderById = async (req, res) => {
  const { id } = req.params;
  try {
    const order = await pool.query(
      `SELECT o.*, 
        json_agg(json_build_object(
          'product_id', oi.product_id,
          'quantity', oi.quantity,
          'price', oi.price_at_time,
          'name', p.name,
          'image', p.image
        )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = $1 AND o.user_id = $2
      GROUP BY o.id`,
      [id, req.user.id]
    );

    if (order.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
};