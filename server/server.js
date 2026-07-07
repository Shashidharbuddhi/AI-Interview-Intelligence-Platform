const app = require('./app');
const config = require('./src/config');
const connectDB = require('./src/config/db');

const startServer = async () => {
    // Attempt MongoDB connection
    await connectDB();

    app.listen(config.port, () => {
        console.log(`
╔══════════════════════════════════════════════════╗
║   🚀 AI Interview Platform - API Server         ║
║   Environment: ${config.nodeEnv.padEnd(33)}║
║   Port: ${String(config.port).padEnd(40)}║
║   AI Service: ${config.aiServiceUrl.padEnd(34)}║
╚══════════════════════════════════════════════════╝
    `);
    });
};

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});
