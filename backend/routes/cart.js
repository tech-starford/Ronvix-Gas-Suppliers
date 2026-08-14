import express from 'express';
import { getCart, addToCart, updateCartItem, removeFromCart, mergeCart } from '../controllers/cartController.js';
// import { authenticate } from '../middleware/auth.js';
import authenticate from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getCart);
router.post('/', addToCart);
router.put('/:id', updateCartItem);
router.delete('/:id', removeFromCart);
router.post('/merge', mergeCart);

/* router.delete('/clear', async (req, res) => {
    const userId = req.user.id;
    try {
        await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
        res.json([]);
    } catch (error) {
        console.error('Error clearing cart:', error);
        res.status(500).json({ error: 'Failed to clear cart' });
    }
}); */

export default router;