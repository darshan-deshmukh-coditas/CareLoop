import 'dotenv/config';
import express from 'express';
import { verifyInternalToken, Logger, createRequestLogger, ResponseHandler } from 'shared-common';
import { env } from './config.js';
import authRoutes from './auth.routes.js';

const app = express();
const logger = new Logger('auth');

app.use(express.json());
app.use(createRequestLogger(logger));

// Internal verification middleware
const internalAuthMiddleware = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.headers['x-internal-token'] as string;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Missing internal token' });
  }
  try {
    verifyInternalToken(token, env.INTERNAL_JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid internal token' });
  }
};

app.use(internalAuthMiddleware);

// Mount routes
app.use(authRoutes.path, authRoutes.router);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err.statusCode) {
    return res.status(err.statusCode).json(new ResponseHandler(null, err));
  }
  
  logger.error('Unhandled error details:', err);
  return res.status(500).json(new ResponseHandler(null, {
    statusCode: 500,
    message: err.message || 'Internal Server Error'
  }));
});

app.listen(env.PORT, () => {
  logger.info(`Auth service running on port ${env.PORT}`);
});
