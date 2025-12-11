const mongoose = require('mongoose');

// Store Schema - connected Shopify stores
const storeSchema = new mongoose.Schema({
    // Owner of this store connection
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // Shopify store info
    shopDomain: {
        type: String,
        required: true,
        unique: true
    },
    shopName: {
        type: String
    },
    accessToken: {
        type: String,
        required: true
    },

    // App customization settings
    settings: {
        appName: {
            type: String,
            default: 'My Store App'
        },
        theme: {
            type: String,
            default: 'default'
        },
        primaryColor: {
            type: String,
            default: '#000000'
        },
        secondaryColor: {
            type: String,
            default: '#ffffff'
        },
        logo: {
            type: String,
            default: ''
        }
    },

    // Store status
    isActive: {
        type: Boolean,
        default: true
    },

    // Shopify store details (synced from API)
    shopifyData: {
        email: String,
        currency: String,
        timezone: String,
        country: String
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Store', storeSchema);
