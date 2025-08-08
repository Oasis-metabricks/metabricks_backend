# MetaBricks Backend

This is the Node.js backend server for the MetaBricks NFT platform, synced from the live Heroku deployment.

## 🚀 Live Deployment

- **URL**: https://metabricks-backend-api-66e7d2abb038.herokuapp.com
- **Status**: ✅ Active
- **Last Sync**: $(date)

## 📊 Current Data

- **Total Bricks**: 432 (24x18 wall)
- **Brick Types**:
  - Regular: 360 bricks ($10 each)
  - Industrial: 60 bricks ($25 each)
  - Legendary: 12 bricks ($100 each)
- **Minted Bricks**: 12 (see `heroku_sync_data.json` for details)

## 🏗️ Architecture

### Core Components

- **Express.js Server**: RESTful API endpoints
- **Stripe Integration**: Payment processing
- **Brick Management**: 432 brick wall state management
- **Webhook Support**: Stripe webhook processing

### API Endpoints

#### Bricks
- `GET /bricks` - Get all 432 bricks
- `GET /brick-stats` - Get brick statistics
- `GET /brick/:id` - Get specific brick by ID
- `GET /minted-bricks` - Get list of minted brick IDs
- `POST /reset-minted-bricks` - Reset all bricks to unsold state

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
├── brickWallState.js      # Brick wall state management
├── package.json           # Dependencies and scripts
├── env.example           # Environment variables template
├── README.md             # This file
├── heroku_sync_data.json # Synced data from Heroku
└── node_modules/         # Dependencies
```

## 🔄 Data Sync

This repository contains data synced from the live Heroku deployment:

- **Brick Data**: All 432 bricks with current state
- **Minted Bricks**: 12 bricks that have been purchased
- **IPFS Metadata**: Real Pinata IPFS hashes

### Sync Process

The data was synced using `sync_heroku_data.js` which:
1. Fetches current brick data from Heroku
2. Transforms data to match local structure
3. Updates `brickWallState.js` with live data
4. Saves raw data to `heroku_sync_data.json`

## 🚀 Deployment

### Heroku

This backend is currently deployed on Heroku at:
`https://metabricks-backend-api-66e7d2abb038.herokuapp.com`

### Local Development

```bash
npm run dev  # Uses nodemon for auto-restart
```

### Production

```bash
npm start    # Uses node directly
```

## 📈 Monitoring

- **Health Check**: `GET /health`
- **Brick Stats**: `GET /brick-stats`
- **Error Logging**: Console and Heroku logs

## 🔗 Frontend Integration

The frontend connects to this backend via:
- **Local**: `http://localhost:3001`
- **Production**: `https://metabricks-backend-api-66e7d2abb038.herokuapp.com`

## 📝 License

This project is part of the MetaBricks NFT platform.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For support, please contact the MetaBricks team.
