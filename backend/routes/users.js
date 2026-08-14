import express from 'express';
import { verifyToken } from '../middleware/auth.js';
import { getProfile, updateProfile, getUserOrders } from '../controllers/userController.js';

const router = express.Router();

router.use(verifyToken); // All routes below require authentication

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/orders', getUserOrders);

export default router;