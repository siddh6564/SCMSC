import express from 'express';
import { protectRoute } from '../middleware/auth.js';
import { chatWithBot } from '../controllers/botController.js';

const botRouter = express.Router();

botRouter.post('/chat', protectRoute, chatWithBot);

export default botRouter;