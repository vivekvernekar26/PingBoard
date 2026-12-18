import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }
  if (mongoose.connection.readyState === 1) {
    return;
  }
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}
