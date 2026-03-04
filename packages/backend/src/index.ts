import express, { type Express } from 'express';
import cors from 'cors';
import { createSessionMiddleware } from './lib/session.js';
import { errorHandler } from './middleware/error-handler.js';
import authRoutes from './routes/auth.js';
import roleRoutes from './routes/roles.js';
import userRoutes from './routes/users.js';
import permissionRoutes from './routes/permissions.js';
import contractTypeRoutes from './routes/contract-types.js';
import contactRoutes from './routes/contacts.js';
import contractRoutes from './routes/contracts.js';
import documentRoutes from './routes/documents.js';
import auditLogRoutes from './routes/audit-logs.js';
import notificationRoutes from './routes/notifications.js';
import notificationPrefRoutes from './routes/notification-preferences.js';
import dashboardRoutes from './routes/dashboard.js';
import exportRoutes from './routes/export.js';

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Core middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(createSessionMiddleware());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/contract-types', contractTypeRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api', documentRoutes);
app.use('/api/audit-logs', auditLogRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/notification-preferences', notificationPrefRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/export', exportRoutes);

// Error handling
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export default app;
