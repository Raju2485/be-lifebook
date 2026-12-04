import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import path from 'path';

import { specs } from './config/swagger';
import { specs1 } from './config/swagger1';
import v1Router from './routes/v1/index';
import morgan from 'morgan';
const { sanitizeObject } = require('./utils/sanitize.js');
import { getSchema } from './controllers/getSchema';

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin:
      process.env.NODE_ENV === 'production'
        ? ['https://yourdomain.com']
        : [
            'http://localhost:5173',
            'http://localhost:5174',
            'http://localhost:3001',
          ],
    credentials: true,
  })
);

app.use(morgan('dev'));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object')
    req.body = sanitizeObject(req.body);
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      (req.query as Record<string, unknown>)[key] = sanitizeObject(
        (req.query as Record<string, unknown>)[key]
      );
    }
  }
  next();
});

app.get('/', (req: Request, res: Response) => {
  return res.status(200).send(
    `<div style="text-align:center";> <br />
<h2>Welcome to Lifebook App</h2>
<h3><a href='/api-docs'> Goto API documentation </a></h3>
<h3><a href='/api-docs/v1'> Goto API documentation (V1)</a></h3>
</div>`
  );
});

// Swagger UI — mount the longer path first so /api-docs does not swallow /api-docs/v1
const swaggerUiOptions = {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'API Documentation',
  swaggerOptions: {
    docExpansion: 'none',
    persistAuthorization: true,
  },
};

app.use(
  '/api-docs/v1',
  swaggerUi.serveFiles(specs1),
  swaggerUi.setup(specs1, swaggerUiOptions)
);
app.use(
  '/api-docs',
  swaggerUi.serveFiles(specs),
  swaggerUi.setup(specs, swaggerUiOptions)
);

// V1 routes
app.use('/api/v1', v1Router);

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true });
});

// Health check
app.get('/api/schema', getSchema);

// Serve uploaded files (must use app.use so /files/<filename> is matched)
app.use('/files', express.static(path.join(process.cwd(), 'src', 'uploads')));

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Global error handler:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
);

export default app;
