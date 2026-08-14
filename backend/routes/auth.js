import express from 'express';
import { register, login } from '../controllers/authController.js';
import { validate, registerValidator, loginValidator } from '../utils/validators.js';

const router = express.Router();

router.post('/register', validate(registerValidator), register);
router.post('/login', validate(loginValidator), login);

export default router;