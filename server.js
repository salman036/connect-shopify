// Load environment variables first
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const shopifyRoutes = require('./routes/shopify');
const webhookRoutes = require('./routes/webhooks');

// Initialize Express app
const app = express();

// ==================== MIDDLEWARE ====================

// Enable CORS
app.use(cors());

// Webhook routes need raw body for HMAC verification
// So we handle them before JSON parsing
app.use('/webhooks', express.raw({ type: 'application/json' }), (req, res, next) => {
    // Store raw body for HMAC verification
    req.rawBody = req.body.toString();
    // Parse JSON
    req.body = JSON.parse(req.body);
    next();
});

// Parse JSON for all other routes
app.use(express.json());

// Parse URL-encoded data
app.use(express.urlencoded({ extended: true }));

// ==================== ROUTES ====================

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Shofife API is running!',
        version: '1.0.0'
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/shopify', shopifyRoutes);
app.use('/webhooks', webhookRoutes);

// ==================== ERROR HANDLING ====================

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// ==================== START SERVER ====================

const PORT = process.env.PORT || 3000;

// Connect to MongoDB and start server
const startServer = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Start Express server
        app.listen(PORT, () => {
            console.log('='.repeat(50));
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log('='.repeat(50));
            console.log('\nAvailable Endpoints:');
            console.log('  GET  /                        - Health check');
            console.log('  POST /api/auth/register       - Register new user');
            console.log('  POST /api/auth/login          - Login');
            console.log('  GET  /api/auth/me             - Get current user');
            console.log('  GET  /api/shopify/install     - Start Shopify OAuth');
            console.log('  GET  /api/shopify/callback    - OAuth callback');
            console.log('  GET  /api/shopify/stores      - Get connected stores');
            console.log('  GET  /api/shopify/products/:id - Get products');
            console.log('  POST /api/shopify/sync/:id    - Sync products');
            console.log('  PUT  /api/shopify/stores/:id/settings - Update settings');
            console.log('\nWebhooks:');
            console.log('  POST /webhooks/products/create');
            console.log('  POST /webhooks/products/update');
            console.log('  POST /webhooks/products/delete');
            console.log('  POST /webhooks/orders/create');
            console.log('  POST /webhooks/app/uninstalled');
            console.log('\n' + '='.repeat(50));
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();
