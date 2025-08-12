# MetaBricks Backend

This is the Node.js backend server for the MetaBricks NFT platform, synced from the live Heroku deployment.

## 🚀 Live Deployment

- **URL**: https://metabricks-backend-api-66e7d2abb038.herokuapp.com
- **Status**: ✅ Active
- **Last Sync**: $(date)

## 📊 Current Data

- **Total Bricks**: 432 (24x18 wall)
- **Brick System**: Mystery Box - All bricks cost $50
- **IPFS Hash**: `bafybeihkspp2kxsz4moylkgjpkdwm4sbafqluqmtzh3hy7x42jhvx6n5ym`
- **Minted Bricks**: 12 (see `heroku_sync_data.json` for details)

## 🎲 Mystery System

### **How It Works:**
- **All bricks cost $50** - no price variation
- **Rarity is hidden** until after purchase
- **Perks revealed** at completion milestones
- **Guaranteed perk**: MetaBrick Keychain for every purchase

### **Perk Reveal Thresholds:**
- **10% (43 bricks)**: First exciting perks (FREE hApp, FREE OLAND, FREE Statue)
- **25% (108 bricks)**: Bronze and Silver API access
- **50% (216 bricks)**: Gold API and premium perks
- **75% (324 bricks)**: Advanced integration perks
- **100% (432 bricks)**: OASIS integration and early access

## 🏗️ Architecture

### Core Components

- **Express.js Server**: RESTful API endpoints
- **Stripe Integration**: Payment processing
- **Brick Management**: 432 brick wall state management
- **Webhook Support**: Stripe webhook processing
- **Mystery System**: Threshold-based perk reveals

### API Endpoints

#### Bricks
- `GET /bricks` - Get all 432 bricks
- `GET /brick-stats` - Get brick statistics
- `GET /brick/:id` - Get specific brick by ID
- `GET /minted-bricks` - Get list of minted brick IDs
- `POST /reset-minted-bricks` - Reset all bricks to unsold state

#### Mystery System
- `GET /mystery-system` - Get completion milestone information

#### Payments
- `POST /create-checkout-session` - Create Stripe checkout session
- `GET /check-payment-status/:sessionId` - Check payment status
- `POST /webhook` - Stripe webhook endpoint

#### Health
- `GET /health` - Health check endpoint

## 🛠️ Setup

### Prerequisites

- Node.js >= 16.0.0
- npm or yarn

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/metabricks_backend.git
   cd metabricks_backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Environment variables**:
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Start the server**:
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## 🔧 Environment Variables

See `env.example` for all required environment variables:

- `STRIPE_SECRET_KEY` - Stripe secret key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret
- `PORT` - Server port (default: 3001)
- `FRONTEND_URL` - Frontend URL for redirects

## 📁 Project Structure

```
metabricks_backend/
├── server.js              # Main Express server
├── brickWallState.js      # Brick wall state management (Updated)
├── package.json           # Dependencies and scripts
├── env.example           # Environment variables template
├── README.md             # This file
├── heroku_sync_data.json # Synced data from Heroku
└── node_modules/         # Dependencies
```

## 🚀 Deployment to Heroku

### **Update and Deploy:**

1. **Commit your changes**:
   ```bash
   git add .
   git commit -m "Update to new mystery system with randomized IPFS hash"
   ```

2. **Push to Heroku**:
   ```bash
   git push heroku main
   ```

3. **Verify deployment**:
   ```bash
   heroku logs --tail
   ```

### **What's Been Updated:**

- ✅ **New IPFS Hash**: `bafybeihkspp2kxsz4moylkgjpkdwm4sbafqluqmtzh3hy7x42jhvx6n5ym`
- ✅ **Uniform Pricing**: All bricks now $50
- ✅ **Mystery System**: Rarity hidden until purchase
- ✅ **Threshold Perks**: Perks revealed at completion milestones
- ✅ **Sequential Minting**: Bricks 1-432 in order
- ✅ **API Endpoints**: New mystery system endpoint

## 🎯 Next Steps

1. **Deploy to Heroku** with updated code
2. **Test the complete flow** end-to-end
3. **Verify mystery system** is working
4. **Monitor perk reveals** at thresholds
5. **Launch MetaBricks** for public sale!

---
*Last Updated: $(date)*
*MetaBricks Mystery System Ready!* 🎲✨
