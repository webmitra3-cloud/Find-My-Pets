import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import rootRouter from './routes/root.js';
import errorHandler from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const createApp = (): Express => {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );
  const allowedOrigins = [
    process.env.CLIENT_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ].filter(Boolean) as string[];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 200,
      message: 'Too many requests, please try again later.'
    })
  );
  app.use(morgan('tiny'));
  app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

  const swaggerSpec = swaggerJSDoc({
    definition: {
      openapi: '3.0.3',
      info: {
        title: 'FindMyPet API',
        version: '1.0.0'
      },
      servers: [
        {
          url: 'http://localhost:4000/api',
          description: 'Local dev server'
        }
      ]
    },
    apis: [path.join(__dirname, './routes/**/*.ts'), path.join(__dirname, './controllers/**/*.ts')]
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api', rootRouter);
  app.use(errorHandler);

  return app;
};

export default createApp;
