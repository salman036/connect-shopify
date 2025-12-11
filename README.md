# Shofife Backend

A simple Node.js backend to connect Shopify stores for mobile app generation.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Start MongoDB** (if using local)
   ```bash
   mongod
   ```

4. **Run the server**
   ```bash
   npm run dev
   ```

## Project Structure

```
shofife/
├── config/db.js          # MongoDB connection
├── middleware/
│   ├── auth.js           # JWT authentication
│   ├── shopifyAuth.js    # Shopify HMAC verification
│   └── errorHandler.js   # Error handling
├── models/
│   ├── User.js           # Merchant accounts
│   ├── Store.js          # Connected stores
│   └── Product.js        # Synced products
├── routes/
│   ├── auth.js           # Auth endpoints
│   ├── shopify.js        # Shopify API endpoints
│   └── webhooks.js       # Webhook handlers
├── services/
│   └── shopifyService.js # Shopify API helper
├── server.js             # Main entry point
└── package.json
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Shopify
- `GET /api/shopify/install?shop=xxx` - Start OAuth
- `GET /api/shopify/callback` - OAuth callback
- `GET /api/shopify/stores` - List connected stores
- `GET /api/shopify/products/:storeId` - Get products
- `POST /api/shopify/sync/:storeId` - Sync products
- `PUT /api/shopify/stores/:storeId/settings` - Update settings

### Webhooks
- `POST /webhooks/products/create`
- `POST /webhooks/products/update`
- `POST /webhooks/products/delete`
- `POST /webhooks/orders/create`
- `POST /webhooks/app/uninstalled`

## Environment Variables

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/shofife
JWT_SECRET=your-secret-key
SHOPIFY_API_KEY=your-api-key
SHOPIFY_API_SECRET=your-api-secret
SHOPIFY_SCOPES=read_products,write_products,read_orders
SHOPIFY_HOST=https://your-domain.com
```

## Shopify Setup

1. Create a Shopify Partner account
2. Create a new app in Partner Dashboard
3. Get API Key and Secret
4. Add your callback URL: `https://your-domain.com/api/shopify/callback`
5. Select required scopes
