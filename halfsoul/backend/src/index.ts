import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import dotenv from 'dotenv';
import publicRoutes from './routes/public';
import adminRoutes from './routes/admin';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), { maxAge: '7d', immutable: true }));

app.use('/api/enquiries', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }));
app.use('/api/admin/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 15 }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'halfsoul-backend' }));
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

app.listen(PORT, () => {
  console.log(`HALF SOUL backend running on http://localhost:${PORT}`);
});
