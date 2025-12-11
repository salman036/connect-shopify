const mongoose = require('mongoose');

// Product Schema - synced products from Shopify
const productSchema = new mongoose.Schema({
    // Which store this product belongs to
    store: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Store',
        required: true
    },

    // Shopify product ID
    shopifyId: {
        type: String,
        required: true
    },

    // Product details
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    handle: {
        type: String
    },

    // Images
    images: [{
        id: String,
        src: String,
        alt: String
    }],

    // Variants (sizes, colors, etc)
    variants: [{
        id: String,
        title: String,
        price: String,
        compareAtPrice: String,
        sku: String,
        inventoryQuantity: Number
    }],

    // Pricing
    price: {
        type: String,
        default: '0.00'
    },
    compareAtPrice: {
        type: String
    },

    // Status
    status: {
        type: String,
        enum: ['active', 'draft', 'archived'],
        default: 'active'
    },

    // Category/Collection
    productType: {
        type: String
    },
    vendor: {
        type: String
    },
    tags: [String]
}, {
    timestamps: true
});

// Compound index for faster queries
productSchema.index({ store: 1, shopifyId: 1 }, { unique: true });

module.exports = mongoose.model('Product', productSchema);
