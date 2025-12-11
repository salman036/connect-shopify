const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const auth = require('../middleware/auth');
const { verifyOAuthCallback } = require('../middleware/shopifyAuth');
const User = require('../models/User');
const Store = require('../models/Store');
const Product = require('../models/Product');
const ShopifyService = require('../services/shopifyService');

const router = express.Router();

// ==================== START OAUTH INSTALL ====================
// GET /api/shopify/install?shop=example.myshopify.com
router.get('/install', auth, async (req, res, next) => {
    try {
        const { shop } = req.query;

        if (!shop) {
            return res.status(400).json({
                success: false,
                message: 'Shop domain is required (e.g., example.myshopify.com)'
            });
        }

        // Generate a random state for security
        const state = crypto.randomBytes(16).toString('hex');

        // Store state in session/temp storage (for now, we'll pass it)
        // In production, store in Redis or DB

        // Build OAuth URL
        const redirectUri = `${process.env.SHOPIFY_HOST}/api/shopify/callback`;
        const scopes = process.env.SHOPIFY_SCOPES;

        const authUrl = `https://${shop}/admin/oauth/authorize?` +
            `client_id=${process.env.SHOPIFY_API_KEY}` +
            `&scope=${scopes}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&state=${state}`;

        res.json({
            success: true,
            message: 'Redirect user to this URL',
            authUrl
        });
    } catch (error) {
        next(error);
    }
});

// ==================== OAUTH CALLBACK ====================
// GET /api/shopify/callback
router.get('/callback', verifyOAuthCallback, async (req, res, next) => {
    try {
        const { shop, code } = req.query;

        if (!shop || !code) {
            return res.status(400).json({
                success: false,
                message: 'Missing shop or code parameter'
            });
        }

        // Exchange code for access token
        const tokenResponse = await axios.post(
            `https://${shop}/admin/oauth/access_token`,
            {
                client_id: process.env.SHOPIFY_API_KEY,
                client_secret: process.env.SHOPIFY_API_SECRET,
                code
            }
        );

        const { access_token } = tokenResponse.data;

        // Get shop details
        const shopifyService = new ShopifyService(shop, access_token);
        const shopData = await shopifyService.getShop();

        // Check if store already exists
        let store = await Store.findOne({ shopDomain: shop });

        if (store) {
            // Update existing store
            store.accessToken = access_token;
            store.shopName = shopData.name;
            store.shopifyData = {
                email: shopData.email,
                currency: shopData.currency,
                timezone: shopData.timezone,
                country: shopData.country_name
            };
            await store.save();
        } else {
            // Create new store
            // Note: In a real app, you'd get the user from a session/token
            // For now, we'll require a user_id in the state or handle differently

            store = await Store.create({
                user: req.query.user_id, // Pass user_id in state in production
                shopDomain: shop,
                shopName: shopData.name,
                accessToken: access_token,
                shopifyData: {
                    email: shopData.email,
                    currency: shopData.currency,
                    timezone: shopData.timezone,
                    country: shopData.country_name
                }
            });

            // Add store to user's stores array
            if (req.query.user_id) {
                await User.findByIdAndUpdate(req.query.user_id, {
                    $addToSet: { stores: store._id }
                });
            }
        }

        // Register webhooks
        await shopifyService.registerAllWebhooks(process.env.SHOPIFY_HOST);

        // In production, redirect to your dashboard
        res.json({
            success: true,
            message: 'Store connected successfully!',
            store: {
                id: store._id,
                shopDomain: store.shopDomain,
                shopName: store.shopName
            }
        });
    } catch (error) {
        next(error);
    }
});

// ==================== GET CONNECTED STORES ====================
// GET /api/shopify/stores
router.get('/stores', auth, async (req, res, next) => {
    try {
        const stores = await Store.find({ user: req.user._id });

        res.json({
            success: true,
            count: stores.length,
            stores
        });
    } catch (error) {
        next(error);
    }
});

// ==================== GET PRODUCTS FROM SHOPIFY ====================
// GET /api/shopify/products/:storeId
router.get('/products/:storeId', auth, async (req, res, next) => {
    try {
        const store = await Store.findOne({
            _id: req.params.storeId,
            user: req.user._id
        });

        if (!store) {
            return res.status(404).json({
                success: false,
                message: 'Store not found'
            });
        }

        const shopifyService = new ShopifyService(store.shopDomain, store.accessToken);
        const products = await shopifyService.getProducts();

        res.json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        next(error);
    }
});

// ==================== SYNC PRODUCTS FROM SHOPIFY ====================
// POST /api/shopify/sync/:storeId
router.post('/sync/:storeId', auth, async (req, res, next) => {
    try {
        const store = await Store.findOne({
            _id: req.params.storeId,
            user: req.user._id
        });

        if (!store) {
            return res.status(404).json({
                success: false,
                message: 'Store not found'
            });
        }

        const shopifyService = new ShopifyService(store.shopDomain, store.accessToken);
        const products = await shopifyService.getProducts(250); // Max limit

        let synced = 0;

        for (const product of products) {
            // Upsert product
            await Product.findOneAndUpdate(
                { store: store._id, shopifyId: product.id.toString() },
                {
                    store: store._id,
                    shopifyId: product.id.toString(),
                    title: product.title,
                    description: product.body_html,
                    handle: product.handle,
                    images: product.images.map(img => ({
                        id: img.id.toString(),
                        src: img.src,
                        alt: img.alt
                    })),
                    variants: product.variants.map(v => ({
                        id: v.id.toString(),
                        title: v.title,
                        price: v.price,
                        compareAtPrice: v.compare_at_price,
                        sku: v.sku,
                        inventoryQuantity: v.inventory_quantity
                    })),
                    price: product.variants[0]?.price || '0.00',
                    compareAtPrice: product.variants[0]?.compare_at_price,
                    status: product.status,
                    productType: product.product_type,
                    vendor: product.vendor,
                    tags: product.tags.split(', ').filter(t => t)
                },
                { upsert: true, new: true }
            );
            synced++;
        }

        res.json({
            success: true,
            message: `Synced ${synced} products`,
            count: synced
        });
    } catch (error) {
        next(error);
    }
});

// ==================== UPDATE STORE SETTINGS ====================
// PUT /api/shopify/stores/:storeId/settings
router.put('/stores/:storeId/settings', auth, async (req, res, next) => {
    try {
        const { appName, theme, primaryColor, secondaryColor, logo } = req.body;

        const store = await Store.findOneAndUpdate(
            { _id: req.params.storeId, user: req.user._id },
            {
                settings: {
                    appName,
                    theme,
                    primaryColor,
                    secondaryColor,
                    logo
                }
            },
            { new: true }
        );

        if (!store) {
            return res.status(404).json({
                success: false,
                message: 'Store not found'
            });
        }

        res.json({
            success: true,
            message: 'Settings updated',
            store
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
