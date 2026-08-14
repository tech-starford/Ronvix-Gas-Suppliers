import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { createOrder, getOrderById } from '../controllers/orderController.js';

const router = express.Router();

router.use(verifyToken);

router.post('/', createOrder);
router.get('/:id', getOrderById);

export default router;