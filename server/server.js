import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { connectDB } from './config/db.js';
import userRouter from './routes/userRoutes.js';
import complaintRouter from './routes/complaintRoutes.js';
import botRouter from './routes/botRoutes.js';
import handlerRouter from './routes/handlerRoutes.js';
import { startEscalationEngine } from './services/escalationService.js';

dotenv.config();

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));

app.get('/', (req, res) => res.send('🏙️ Smart City Grievance API is running!'));

app.use('/api/auth',      userRouter);
app.use('/api/complaint', complaintRouter);
app.use('/api/bot',       botRouter);
app.use('/api/handler',   handlerRouter);

await connectDB();
startEscalationEngine();

app.listen(PORT, () => console.log(`🚀 Server running on PORT: ${PORT}`));