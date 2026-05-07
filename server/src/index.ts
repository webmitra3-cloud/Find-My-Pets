import http from 'node:http';
import dotenv from 'dotenv';
import createApp from './app.js';
import connectDb from './config/db.js';
import logger from './utils/logger.js';
import { initSocket } from './services/socket.js';

dotenv.config();

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/findmypet';

const app = createApp();
const server = http.createServer(app);

initSocket(server);

const start = async () => {
  await connectDb(MONGO_URI);
  server.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT}`);
  });
};

start().catch((error) => {
  logger.error('Failed to start server', { error });
});
