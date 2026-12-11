import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cron from 'node-cron';
import { env } from './config/env.js';
import { checkDbConnection, prisma } from './db/database.js';
import authRoutes from './routes/auth.js';
import storageRoutes from './routes/storage.js';
import bookRoutes from './routes/books.js';
import libraryRoutes from './routes/libraries.js';
import memberRoutes from './routes/members.js';
import circulationRoutes from './routes/circulation.js';
import dashboardRoutes from './routes/dashboard.js';
import resourceRoutes from './routes/resources.js';
import reportRoutes from './routes/reports.js';
import acquisitionRoutes from './routes/acquisitions.js';
import billingRoutes from './routes/billing.js';
import planRoutes from './routes/plans.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/libraries', libraryRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/circulation', circulationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/acquisitions', acquisitionRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/plans', planRoutes);

app.get('/api/health', async (_req, res) => {
  try {
    await checkDbConnection();
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

// Mark overdue loans daily at 1:00 AM
cron.schedule('0 1 * * *', async () => {
  try {
    await prisma.transaction.updateMany({
      where: { status: 'active', dueDate: { lt: new Date() } },
      data: { status: 'overdue' },
    });
  } catch (err) {
    console.error('Overdue cron failed:', err);
  }
});

app.listen(env.port, () => {
  console.log(`Library ERP API running on http://localhost:${env.port}`);
});