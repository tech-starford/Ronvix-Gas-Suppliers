import pool from '../config/db.js';

export const getWishlist = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(
            `SELECT w.id, w.product_id, p.name, p.price, p.image, p.category 
             FROM wishlist w 
             JOIN products p ON w.product_id = p.id 
             WHERE w.user_id = $1`,
            [userId]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching wishlist:', error);
        res.status(500).json({ error: 'Failed to fetch wishlist' });
    }
};

export const addToWishlist = async (req, res) => {
    const userId = req.user.id;
    const { productId } = req.body;
    try {
        await pool.query(
            'INSERT INTO wishlist (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [userId, productId]
        );
        // Return updated wishlist
        const updated = await pool.query(
            `SELECT w.id, w.product_id, p.name, p.price, p.image 
             FROM wishlist w 
             JOIN products p ON w.product_id = p.id 
             WHERE w.user_id = $1`,
            [userId]
        );
        res.json(updated.rows);
    } catch (error) {
        console.error('Error adding to wishlist:', error);
        res.status(500).json({ error: 'Failed to add to wishlist' });
    }
};

export const removeFromWishlist = async (req, res) => {
    const userId = req.user.id;
    const { productId } = req.params;
    try {
        await pool.query('DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2', [userId, productId]);
        const updated = await pool.query(
            `SELECT w.id, w.product_id, p.name, p.price, p.image 
             FROM wishlist w 
             JOIN products p ON w.product_id = p.id 
             WHERE w.user_id = $1`,
            [userId]
        );
        res.json(updated.rows);
    } catch (error) {
        console.error('Error removing from wishlist:', error);
        res.status(500).json({ error: 'Failed to remove from wishlist' });
    }
};