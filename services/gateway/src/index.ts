import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createProxyMiddleware } from 'http-proxy-middleware';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { signInternalToken, Logger, createRequestLogger } from 'shared-common';

const logger = new Logger('gateway');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const CLIENT_JWT_SECRET = process.env.CLIENT_JWT_SECRET || 'careloop_client_jwt_secret_key_12345';
const INTERNAL_JWT_SECRET = process.env.INTERNAL_JWT_SECRET || 'careloop_internal_jwt_secret_key_54321';

app.use(cookieParser());
// Removed express.json() to prevent consuming request bodies before proxying
app.use(createRequestLogger(logger));

// Set up public static asset paths
const publicPath = fs.existsSync(path.join(__dirname, 'public')) 
  ? path.join(__dirname, 'public') 
  : path.join(__dirname, '../src/public');

const uploadsPath = path.join(publicPath, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

app.use('/uploads', express.static(uploadsPath));

// Configure Multer for local uploads
const storage = multer.diskStorage({
  destination: (req: express.Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadsPath);
  },
  filename: (req: express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Helper to check user context
interface DecodedToken {
  id: string;
  role: string;
  email: string;
}

const getContext = (req: express.Request): DecodedToken | null => {
  const token = req.cookies.authCookie;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, CLIENT_JWT_SECRET) as DecodedToken;
    return decoded;
  } catch (err) {
    return null;
  }
};

// API Upload Endpoint
app.post('/api/upload', upload.single('file'), (req: express.Request, res: express.Response) => {
  const context = getContext(req);
  if (!context) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' });
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    data: {
      fileName: req.file.originalname,
      fileUrl,
      fileType: req.file.mimetype
    }
  });
});

// Setup proxy middlewares
const proxyOptions = (targetUrl: string, prefix: string) => {
  return createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: (path, req) => req.originalUrl,
    on: {
      proxyReq: (proxyReq: any, req: any, res: any) => {
        const context = getContext(req as express.Request);
        if (context) {
          proxyReq.setHeader('X-User-Id', context.id);
          proxyReq.setHeader('X-User-Role', context.role);
          proxyReq.setHeader('X-User-Email', context.email);
        }

        // Always sign a short-lived internal JWT (30s) for verification by target microservices
        const sub = context ? context.id : 'anonymous';
        const role = context ? context.role : 'anonymous';
        const internalToken = signInternalToken({ sub, role }, INTERNAL_JWT_SECRET);
        proxyReq.setHeader('X-Internal-Token', internalToken);
      },
      error: (err: any, req: any, res: any) => {
        logger.error(`Proxy error: ${req.method} ${req.originalUrl} → ${targetUrl}:`, err);
        if (!res.headersSent) {
          res.status(502).json({ success: false, message: 'Service temporarily unavailable. Please try again.' });
        }
      }
    }
  });
};

app.use('/api/auth', proxyOptions('http://127.0.0.1:5001', '/api/auth'));
app.use('/api/appointments', proxyOptions('http://127.0.0.1:5002', '/api/appointments'));

// Proxy WebSocket connections for Socket.io
app.use('/socket.io', createProxyMiddleware({
  target: 'http://127.0.0.1:5004',
  ws: true,
  changeOrigin: true,
  pathRewrite: (path, req) => req.originalUrl,
  on: {
    error: (err: any, req: any, res: any) => {
      logger.error(`WebSocket Proxy Error: ${req.method} ${req.originalUrl}:`, err);
      if (res && !res.headersSent) {
        res.status(502).send('WebSocket Service Unavailable');
      }
    }
  }
}));

// Serve UI assets
app.use(express.static(publicPath));

// Frontend Fallback SPA Route
app.get('*', (req: express.Request, res: express.Response) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API Route Not Found' });
  }
  res.sendFile(path.join(publicPath, 'index.html'));
});

app.listen(PORT, () => {
  logger.info(`Gateway running on port ${PORT}`);
});
