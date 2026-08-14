import pool from '../config/db.js';

// Get cart for logged-in user
export const getCart = async (req, res) => {
  try {
    const userId = req.user.id; // Assuming auth middleware sets req.user
    const result = await pool.query(
      `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image, p.category, p.in_stock 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.user_id = $1`,
      [userId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
};

// Add item to cart (or update quantity if exists)
export const addToCart = async (req, res) => {
  const userId = req.user.id;
  const { productId, quantity = 1 } = req.body;
  try {
    // Check if item already in cart
    const existing = await pool.query(
      'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );
    if (existing.rows.length > 0) {
      // Update quantity
      const newQuantity = existing.rows[0].quantity + quantity;
      await pool.query(
        'UPDATE cart_items SET quantity = $1 WHERE id = $2',
        [newQuantity, existing.rows[0].id]
      );
    } else {
      // Insert new
      await pool.query(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES ($1, $2, $3)',
        [userId, productId, quantity]
      );
    }
    // Return updated cart
    const updated = await pool.query(
      `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.user_id = $1`,
      [userId]
    );
    res.json(updated.rows);
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
};

// Update quantity
export const updateCartItem = async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  const { quantity } = req.body;
  if (quantity <= 0) {
    return removeFromCart(req, res);
  }
  try {
    // Verify ownership
    const check = await pool.query(
      'SELECT id FROM cart_items WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Cart item not found' });
    }
    await pool.query('UPDATE cart_items SET quantity = $1 WHERE id = $2', [quantity, id]);
    // Return updated cart
    const updated = await pool.query(
      `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.user_id = $1`,
      [userId]
    );
    res.json(updated.rows);
  } catch (error) {
    console.error('Error updating cart item:', error);
    res.status(500).json({ error: 'Failed to update cart' });
  }
};

// Remove item from cart
export const removeFromCart = async (req, res) => {
  const userId = req.user.id;
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM cart_items WHERE id = $1 AND user_id = $2', [id, userId]);
    // Return updated cart
    const updated = await pool.query(
      `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.user_id = $1`,
      [userId]
    );
    res.json(updated.rows);
  } catch (error) {
    console.error('Error removing cart item:', error);
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
};

// Merge guest cart into user cart (after login)
export const mergeCart = async (req, res) => {
  const userId = req.user.id;
  const { guestCart } = req.body; // array of {productId, quantity}
  if (!guestCart || !Array.isArray(guestCart)) {
    return res.status(400).json({ error: 'Invalid cart data' });
  }
  try {
    for (const item of guestCart) {
      if (item.id && item.quantity) {
        const existing = await pool.query(
          'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
          [userId, item.id]
        );
        if (existing.rows.length > 0) {
          // Update quantity
          await pool.query(
            'UPDATE cart_items SET quantity = quantity + $1 WHERE id = $2',
            [item.quantity, existing.rows[0].id]
          );
        } else {
          // Insert new
          await pool.query(
            'INSERT INTO cart_items (user_id, product_id, quantity) VALUES ($1, $2, $3)',
            [userId, item.id, item.quantity]
          );
        }
      }
    }
    // Return merged cart
    const updated = await pool.query(
      `SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image 
       FROM cart_items ci 
       JOIN products p ON ci.product_id = p.id 
       WHERE ci.user_id = $1`,
      [userId]
    );
    res.json(updated.rows);
  } catch (error) {
    console.error('Error merging cart:', error);
    res.status(500).json({ error: 'Failed to merge cart' });
  }
};