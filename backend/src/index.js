import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cron from 'node-cron';
import { env } from './config/env.js';
import { checkDbConnection, prisma } from './db/database.js';
import authRoutes from './routes/auth.js';
import planRoutes from './routes/plans.js';
import subscriptionRoutes from './routes/subscriptions.js';
import memberRoutes from './routes/members.js';
import dashboardRoutes from './routes/dashboard.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/dashboard', dashboardRoutes);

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

// Mark expired student subscriptions daily at 1:00 AM
cron.schedule('0 1 * * *', async () => {
  try {
    await prisma.studentSubscription.updateMany({
      where: { status: 'active', endsAt: { lt: new Date() } },
      data: { status: 'expired' },
    });
  } catch (err) {
    console.error('Subscription expiry cron failed:', err);
  }
});

app.listen(env.port, () => {
  console.log(`Study Library API running on http://localhost:${env.port}`);
});
