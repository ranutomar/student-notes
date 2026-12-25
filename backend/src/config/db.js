const mongoose = require('mongoose');

/**
 * Connect to MongoDB Atlas using MONGODB_URI.
 * Returns true if connected, false if URI is missing.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri || !uri.trim()) {
    console.warn(
      'MONGODB_URI is not set in backend/.env. Database routes will return 503 until MongoDB Atlas is configured.'
    );
    return false;
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB Atlas');
  return true;
}

module.exports = { connectDB };
