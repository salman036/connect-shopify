const crypto = require('crypto');

// Verify Shopify webhook HMAC signature
const verifyWebhook = (req, res, next) => {
    try {
        const hmacHeader = req.headers['x-shopify-hmac-sha256'];

        if (!hmacHeader) {
            return res.status(401).json({
                success: false,
                message: 'No HMAC signature'
            });
        }

        // Calculate HMAC using raw body
        const hash = crypto
            .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
            .update(req.rawBody, 'utf8')
            .digest('base64');

        // Compare signatures
        if (hash !== hmacHeader) {
            console.error('❌ Webhook HMAC verification failed');
            return res.status(401).json({
                success: false,
                message: 'Invalid HMAC signature'
            });
        }

        console.log('✅ Webhook HMAC verified');
        next();
    } catch (error) {
        console.error('Webhook verification error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Webhook verification failed'
        });
    }
};

// Verify OAuth callback (HMAC on query params)
const verifyOAuthCallback = (req, res, next) => {
    try {
        const { hmac, ...params } = req.query;

        if (!hmac) {
            return res.status(401).json({
                success: false,
                message: 'No HMAC in callback'
            });
        }

        // Sort params and create query string
        const sortedParams = Object.keys(params)
            .sort()
            .map(key => `${key}=${params[key]}`)
            .join('&');

        // Calculate HMAC
        const hash = crypto
            .createHmac('sha256', process.env.SHOPIFY_API_SECRET)
            .update(sortedParams)
            .digest('hex');

        // Compare
        if (hash !== hmac) {
            console.error('❌ OAuth callback HMAC verification failed');
            return res.status(401).json({
                success: false,
                message: 'Invalid callback signature'
            });
        }

        console.log('✅ OAuth callback verified');
        next();
    } catch (error) {
        console.error('OAuth verification error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'OAuth verification failed'
        });
    }
};

module.exports = { verifyWebhook, verifyOAuthCallback };
