const express = require('express');
const { verifyWebhook } = require('../middleware/shopifyAuth');
const Store = require('../models/Store');
const Product = require('../models/Product');

const router = express.Router();

// ==================== PRODUCTS/CREATE ====================
// POST /webhooks/products/create
router.post('/products/create', verifyWebhook, async (req, res, next) => {
    try {
        const shopDomain = req.headers['x-shopify-shop-domain'];
        const product = req.body;

        console.log(`📦 New product created: ${product.title} from ${shopDomain}`);

        // Find the store
        const store = await Store.findOne({ shopDomain });

        if (!store) {
            console.log('Store not found, ignoring webhook');
            return res.status(200).send('OK');
        }

        // Create product in our database
        await Product.create({
            store: store._id,
            shopifyId: product.id.toString(),
            title: product.title,
            description: product.body_html,
            handle: product.handle,
            images: product.images?.map(img => ({
                id: img.id.toString(),
                src: img.src,
                alt: img.alt
            })) || [],
            variants: product.variants?.map(v => ({
                id: v.id.toString(),
                title: v.title,
                price: v.price,
                compareAtPrice: v.compare_at_price,
                sku: v.sku,
                inventoryQuantity: v.inventory_quantity
            })) || [],
            price: product.variants?.[0]?.price || '0.00',
            status: product.status,
            productType: product.product_type,
            vendor: product.vendor,
            tags: product.tags?.split(', ').filter(t => t) || []
        });

        console.log('✅ Product saved to database');
        res.status(200).send('OK');
    } catch (error) {
        console.error('❌ Webhook error:', error.message);
        // Always return 200 to Shopify to prevent retries
        res.status(200).send('OK');
    }
});

// ==================== PRODUCTS/UPDATE ====================
// POST /webhooks/products/update
router.post('/products/update', verifyWebhook, async (req, res, next) => {
    try {
        const shopDomain = req.headers['x-shopify-shop-domain'];
        const product = req.body;

        console.log(`📝 Product updated: ${product.title} from ${shopDomain}`);

        const store = await Store.findOne({ shopDomain });

        if (!store) {
            return res.status(200).send('OK');
        }

        // Update product in database
        await Product.findOneAndUpdate(
            { store: store._id, shopifyId: product.id.toString() },
            {
                title: product.title,
                description: product.body_html,
                handle: product.handle,
                images: product.images?.map(img => ({
                    id: img.id.toString(),
                    src: img.src,
                    alt: img.alt
                })) || [],
                variants: product.variants?.map(v => ({
                    id: v.id.toString(),
                    title: v.title,
                    price: v.price,
                    compareAtPrice: v.compare_at_price,
                    sku: v.sku,
                    inventoryQuantity: v.inventory_quantity
                })) || [],
                price: product.variants?.[0]?.price || '0.00',
                status: product.status,
                productType: product.product_type,
                vendor: product.vendor,
                tags: product.tags?.split(', ').filter(t => t) || []
            }
        );

        console.log('✅ Product updated in database');
        res.status(200).send('OK');
    } catch (error) {
        console.error('❌ Webhook error:', error.message);
        res.status(200).send('OK');
    }
});

// ==================== PRODUCTS/DELETE ====================
// POST /webhooks/products/delete
router.post('/products/delete', verifyWebhook, async (req, res, next) => {
    try {
        const shopDomain = req.headers['x-shopify-shop-domain'];
        const { id } = req.body;

        console.log(`🗑️ Product deleted: ${id} from ${shopDomain}`);

        const store = await Store.findOne({ shopDomain });

        if (!store) {
            return res.status(200).send('OK');
        }

        // Delete product from database
        await Product.findOneAndDelete({
            store: store._id,
            shopifyId: id.toString()
        });

        console.log('✅ Product deleted from database');
        res.status(200).send('OK');
    } catch (error) {
        console.error('❌ Webhook error:', error.message);
        res.status(200).send('OK');
    }
});

// ==================== ORDERS/CREATE ====================
// POST /webhooks/orders/create
router.post('/orders/create', verifyWebhook, async (req, res, next) => {
    try {
        const shopDomain = req.headers['x-shopify-shop-domain'];
        const order = req.body;

        console.log(`🛒 New order: #${order.order_number} from ${shopDomain}`);
        console.log(`   Total: ${order.total_price} ${order.currency}`);
        console.log(`   Items: ${order.line_items?.length || 0}`);

        // Here you could:
        // - Send push notification to merchant
        // - Update analytics
        // - Trigger fulfillment workflows

        res.status(200).send('OK');
    } catch (error) {
        console.error('❌ Webhook error:', error.message);
        res.status(200).send('OK');
    }
});

// ==================== APP/UNINSTALLED ====================
// POST /webhooks/app/uninstalled
router.post('/app/uninstalled', verifyWebhook, async (req, res, next) => {
    try {
        const shopDomain = req.headers['x-shopify-shop-domain'];

        console.log(`⚠️ App uninstalled from ${shopDomain}`);

        // Find and deactivate the store
        const store = await Store.findOneAndUpdate(
            { shopDomain },
            {
                isActive: false,
                accessToken: '' // Clear token for security
            }
        );

        if (store) {
            // Optionally: Delete all products
            await Product.deleteMany({ store: store._id });
            console.log('✅ Store deactivated and products removed');
        }

        res.status(200).send('OK');
    } catch (error) {
        console.error('❌ Webhook error:', error.message);
        res.status(200).send('OK');
    }
});

module.exports = router;
