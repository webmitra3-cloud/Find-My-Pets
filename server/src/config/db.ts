import mongoose from 'mongoose';
import logger from '../utils/logger.js';

const connectDb = async (uri: string) => {
  try {
    await mongoose.connect(uri);
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection failed', { error });
    throw error;
  }
};

export default connectDb;
