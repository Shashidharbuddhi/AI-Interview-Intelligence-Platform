const mongoose = require('mongoose');
const config = require('./index');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(config.mongoUri);
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error(`❌ MongoDB Connection Error: ${error.message}`);
        // In development, continue without DB (use in-memory fallback)
        if (config.nodeEnv === 'development') {
            console.log('⚠️  Running without MongoDB - using in-memory storage');
            return null;
        }
        process.exit(1);
    }
};

module.exports = connectDB;
