const axios = require('axios');

// Shopify API helper service
class ShopifyService {
    constructor(shopDomain, accessToken) {
        this.shopDomain = shopDomain;
        this.accessToken = accessToken;
        this.apiVersion = '2024-01'; // Use latest stable version
        this.baseUrl = `https://${shopDomain}/admin/api/${this.apiVersion}`;
    }

    // Make API request to Shopify
    async request(method, endpoint, data = null) {
        try {
            const response = await axios({
                method,
                url: `${this.baseUrl}${endpoint}`,
                headers: {
                    'X-Shopify-Access-Token': this.accessToken,
                    'Content-Type': 'application/json'
                },
                data
            });
            return response.data;
        } catch (error) {
            console.error(`Shopify API Error: ${error.message}`);
            throw error;
        }
    }

    // ==================== SHOP ====================

    // Get shop details
    async getShop() {
        const response = await this.request('GET', '/shop.json');
        return response.shop;
    }

    // ==================== PRODUCTS ====================

    // Get all products (paginated)
    async getProducts(limit = 50, pageInfo = null) {
        let endpoint = `/products.json?limit=${limit}`;
        if (pageInfo) {
            endpoint += `&page_info=${pageInfo}`;
        }
        const response = await this.request('GET', endpoint);
        return response.products;
    }

    // Get single product
    async getProduct(productId) {
        const response = await this.request('GET', `/products/${productId}.json`);
        return response.product;
    }

    // Get product count
    async getProductCount() {
        const response = await this.request('GET', '/products/count.json');
        return response.count;
    }

    // ==================== COLLECTIONS ====================

    // Get custom collections
    async getCollections() {
        const response = await this.request('GET', '/custom_collections.json');
        return response.custom_collections;
    }

    // Get smart collections
    async getSmartCollections() {
        const response = await this.request('GET', '/smart_collections.json');
        return response.smart_collections;
    }

    // ==================== ORDERS ====================

    // Get orders
    async getOrders(limit = 50, status = 'any') {
        const response = await this.request('GET', `/orders.json?limit=${limit}&status=${status}`);
        return response.orders;
    }

    // Get single order
    async getOrder(orderId) {
        const response = await this.request('GET', `/orders/${orderId}.json`);
        return response.order;
    }

    // ==================== CUSTOMERS ====================

    // Get customers
    async getCustomers(limit = 50) {
        const response = await this.request('GET', `/customers.json?limit=${limit}`);
        return response.customers;
    }

    // ==================== WEBHOOKS ====================

    // Register a webhook
    async registerWebhook(topic, address) {
        const response = await this.request('POST', '/webhooks.json', {
            webhook: {
                topic,
                address,
                format: 'json'
            }
        });
        return response.webhook;
    }

    // Get registered webhooks
    async getWebhooks() {
        const response = await this.request('GET', '/webhooks.json');
        return response.webhooks;
    }

    // Delete a webhook
    async deleteWebhook(webhookId) {
        await this.request('DELETE', `/webhooks/${webhookId}.json`);
        return true;
    }

    // Register all required webhooks for our app
    async registerAllWebhooks(baseUrl) {
        const webhooks = [
            { topic: 'products/create', address: `${baseUrl}/webhooks/products/create` },
            { topic: 'products/update', address: `${baseUrl}/webhooks/products/update` },
            { topic: 'products/delete', address: `${baseUrl}/webhooks/products/delete` },
            { topic: 'orders/create', address: `${baseUrl}/webhooks/orders/create` },
            { topic: 'app/uninstalled', address: `${baseUrl}/webhooks/app/uninstalled` }
        ];

        const results = [];
        for (const wh of webhooks) {
            try {
                const result = await this.registerWebhook(wh.topic, wh.address);
                results.push(result);
                console.log(`✅ Registered webhook: ${wh.topic}`);
            } catch (error) {
                console.error(`❌ Failed to register webhook ${wh.topic}:`, error.message);
            }
        }
        return results;
    }
}

module.exports = ShopifyService;
