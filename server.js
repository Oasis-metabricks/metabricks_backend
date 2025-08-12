const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Stripe = require('stripe');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware - Configure CORS for production
app.use(cors({
    origin: [
        'http://localhost:4200',
        'https://metabricks-demo.surge.sh',
        'https://metabricks-demo.surge.sh/',
        'https://metabricks-demo.surge.sh/home'
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Origin', 'Accept']
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize Stripe
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Validate Stripe configuration
if (!process.env.STRIPE_SECRET_KEY) {
    console.error('❌ STRIPE_SECRET_KEY is not set in environment variables');
    process.exit(1);
}

if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.warn('⚠️ STRIPE_WEBHOOK_SECRET is not set - webhook verification will fail');
}

// Import brick wall state
const { getBricks, getBrickStats, getBrickById, markBrickAsSold, resetBrickWall } = require('./brickWallState');

// Routes
app.get('/bricks', (req, res) => {
    try {
        const bricks = getBricks();
        res.json(bricks);
    } catch (error) {
        console.error('Error fetching bricks:', error);
        res.status(500).json({ error: 'Failed to fetch bricks' });
    }
});

app.get('/brick-stats', (req, res) => {
    try {
        const stats = getBrickStats();
        res.json(stats);
    } catch (error) {
        console.error('Error fetching brick stats:', error);
        res.status(500).json({ error: 'Failed to fetch brick stats' });
    }
});

app.get('/brick/:id', (req, res) => {
    try {
        const brick = getBrickById(req.params.id);
        if (brick) {
            res.json(brick);
        } else {
            res.status(404).json({ error: 'Brick not found' });
        }
    } catch (error) {
        console.error('Error fetching brick:', error);
        res.status(500).json({ error: 'Failed to fetch brick' });
    }
});

app.get('/minted-bricks', (req, res) => {
    try {
        const bricks = getBricks();
        const mintedBricks = bricks.filter(brick => brick.sold);
        // Return the full metadataUri instead of just the ID for frontend matching
        res.json({ minted: mintedBricks.map(brick => brick.metadataUri) });
    } catch (error) {
        console.error('Error fetching minted bricks', error);
        res.status(500).json({ error: 'Failed to fetch minted bricks' });
    }
});

// Get mystery system information
app.get('/mystery-system', (req, res) => {
    try {
        const { getCompletionMilestone } = require('./brickWallState');
        const milestone = getCompletionMilestone();
        res.json(milestone);
    } catch (error) {
        console.error('Error fetching mystery system info:', error);
        res.status(500).json({ error: 'Failed to fetch mystery system info' });
    }
});

app.post('/reset-minted-bricks', (req, res) => {
    try {
        resetBrickWall();
        res.json({ message: 'Brick wall reset successfully' });
    } catch (error) {
        console.error('Error resetting brick wall:', error);
        res.status(500).json({ error: 'Failed to reset brick wall' });
    }
});

// Stripe checkout session creation
app.post('/create-checkout-session', async (req, res) => {
    try {
        console.log('🔔 Creating Stripe checkout session:', req.body);
        
        const { brickId, price, metadataUri, walletAddress } = req.body;
        
        // If brickId is not provided, try to extract it from metadataUri
        let actualBrickId = brickId;
        let actualPrice = price;
        
        if (!actualBrickId && metadataUri) {
            // Try to extract brick ID from metadataUri
            const match = metadataUri.match(/(\d+)\.json$/);
            if (match) {
                actualBrickId = parseInt(match[1]);
                console.log(`📦 Extracted brick ID ${actualBrickId} from metadata URI`);
            }
        }
        
        if (!actualPrice) {
            // All bricks now cost $50
            actualPrice = 50;
        }
        
        if (!actualBrickId) {
            console.error('❌ Missing brickId in request');
            return res.status(400).json({ error: 'Missing brickId' });
        }
        
        // Validate brick ID is within range
        if (actualBrickId < 1 || actualBrickId > 432) {
            console.error(`❌ Invalid brick ID: ${actualBrickId}`);
            return res.status(400).json({ error: 'Invalid brick ID. Must be between 1 and 432.' });
        }
        
        // Check if brick is already sold
        const brick = getBrickById(actualBrickId);
        if (brick && brick.sold) {
            console.error(`❌ Brick ${actualBrickId} is already sold`);
            return res.status(400).json({ error: 'Brick is already sold' });
        }
        
        console.log(`💳 Creating Stripe session for Brick #${actualBrickId} at $${actualPrice}`);
        
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `MetaBrick #${actualBrickId}`,
                            description: `MetaBrick NFT - Mystery Box - ${actualBrickId}`,
                            images: ['https://gateway.pinata.cloud/ipfs/bafybeihkspp2kxsz4moylkgjpkdwm4sbafzjvx6n5ym/1.png']
                        },
                        unit_amount: actualPrice * 100, // Convert to cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${process.env.FRONTEND_URL || 'https://metabricks-demo.surge.sh'}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL || 'https://metabricks-demo.surge.sh'}/cancel`,
            metadata: {
                brickId: actualBrickId.toString(),
                metadataUri: metadataUri || '',
                walletAddress: walletAddress || ''
            },
            customer_email: walletAddress ? undefined : undefined, // Optional: collect email if no wallet
            allow_promotion_codes: true
        });

        console.log(`✅ Stripe session created: ${session.id}`);
        res.json({ 
            id: session.id, 
            checkoutUrl: session.url,
            brickId: actualBrickId,
            price: actualPrice
        });
        
    } catch (error) {
        console.error('❌ Error creating checkout session:', error);
        res.status(500).json({ 
            error: 'Failed to create checkout session',
            details: error.message 
        });
    }
});

// Check payment status
app.get('/check-payment-status/:sessionId', async (req, res) => {
    try {
        const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
        res.json({ 
            status: session.payment_status,
            metadata: session.metadata
        });
    } catch (error) {
        console.error('Error checking payment status:', error);
        res.status(500).json({ error: 'Failed to check payment status' });
    }
});

// NFT Minting endpoint
app.post('/mint-nft', async (req, res) => {
    try {
        const { walletAddress, metadataUri } = req.body;
        
        if (!walletAddress || !metadataUri) {
            return res.status(400).json({ error: 'Missing walletAddress or metadataUri' });
        }
        
        // Extract brick ID from metadata URI
        const match = metadataUri.match(/(\d+)\.json$/);
        if (!match) {
            return res.status(400).json({ error: 'Invalid metadata URI format' });
        }
        
        const brickId = parseInt(match[1]);
        
        // Validate brick ID
        if (brickId < 1 || brickId > 432) {
            return res.status(400).json({ error: 'Invalid brick ID. Must be between 1 and 432.' });
        }
        
        // Mark brick as sold in the backend
        const { markBrickAsSold } = require('./brickWallState');
        console.log(`🔨 Attempting to mark brick ${brickId} as sold...`);
        const success = markBrickAsSold(brickId);
        
        if (!success) {
            console.error(`❌ Failed to mark brick ${brickId} as sold`);
            return res.status(400).json({ error: 'Brick not found or already sold' });
        }
        
        console.log(`✅ Brick ${brickId} successfully marked as sold`);
        
        // Log the successful minting
        console.log(`🎉 NFT Minted Successfully!`);
        console.log(`   Brick ID: ${brickId}`);
        console.log(`   Wallet: ${walletAddress}`);
        console.log(`   Metadata: ${metadataUri}`);
        
        // Return success response
        res.json({
            success: true,
            brickId: brickId,
            walletAddress: walletAddress,
            metadataUri: metadataUri,
            message: 'MetaBrick NFT minted successfully!',
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Error minting NFT:', error);
        res.status(500).json({ error: 'Failed to mint NFT: ' + error.message });
    }
});

// Stripe webhook
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    console.log('🔔 Webhook received:', {
        method: req.method,
        url: req.url,
        headers: req.headers,
        bodyLength: req.body ? req.body.length : 0
    });

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
        console.log('✅ Webhook signature verified successfully');
        console.log('📋 Event type:', event.type);
    } catch (err) {
        console.error('❌ Webhook signature verification failed:', err.message);
        console.error('🔑 Expected secret:', endpointSecret);
        console.error('🔑 Received signature:', sig);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const brickId = session.metadata.brickId;
        
        console.log('💰 Checkout session completed:', {
            sessionId: session.id,
            brickId: brickId,
            metadata: session.metadata,
            paymentStatus: session.payment_status,
            amount: session.amount_total,
            currency: session.currency
        });
        
        if (brickId) {
            try {
                // Validate the brick exists and isn't already sold
                const brick = getBrickById(parseInt(brickId));
                if (!brick) {
                    console.error(`❌ Brick ${brickId} not found in system`);
                    return res.status(400).json({ error: 'Brick not found' });
                }
                
                if (brick.sold) {
                    console.warn(`⚠️ Brick ${brickId} already marked as sold`);
                    return res.json({ received: true, warning: 'Brick already sold' });
                }
                
                // Mark brick as sold
                const success = markBrickAsSold(parseInt(brickId));
                if (success) {
                    console.log(`🎉 Brick ${brickId} successfully marked as sold via Stripe payment`);
                    console.log(`   Amount: $${(session.amount_total / 100).toFixed(2)} ${session.currency}`);
                    console.log(`   Wallet: ${session.metadata.walletAddress || 'Not provided'}`);
                } else {
                    console.error(`❌ Failed to mark brick ${brickId} as sold`);
                }
            } catch (error) {
                console.error('❌ Error marking brick as sold:', error);
            }
        } else {
            console.warn('⚠️ No brickId found in session metadata');
        }
    } else if (event.type === 'payment_intent.succeeded') {
        console.log('💳 Payment intent succeeded:', event.data.object.id);
    } else if (event.type === 'payment_intent.payment_failed') {
        console.log('❌ Payment intent failed:', event.data.object.id);
    } else {
        console.log('ℹ️ Webhook event type not handled:', event.type);
    }

    res.json({ received: true });
});

// Test Stripe configuration
app.get('/test-stripe', (req, res) => {
    try {
        const stripeStatus = {
            configured: !!process.env.STRIPE_SECRET_KEY,
            webhookSecret: !!process.env.STRIPE_WEBHOOK_SECRET,
            frontendUrl: process.env.FRONTEND_URL || 'https://metabricks.vercel.app',
            testMode: process.env.STRIPE_SECRET_KEY?.startsWith('sk_test_') || false
        };
        
        res.json({
            status: 'Stripe configuration check',
            ...stripeStatus,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to check Stripe configuration' });
    }
});

// Test endpoint for manual brick marking
app.post('/test-mark-brick-sold', (req, res) => {
    try {
        const { brickId } = req.body;
        
        if (!brickId) {
            return res.status(400).json({ error: 'Missing brickId' });
        }
        
        const success = markBrickAsSold(parseInt(brickId));
        
        if (success) {
            res.json({ 
                success: true, 
                message: `Brick ${brickId} marked as sold`,
                timestamp: new Date().toISOString()
            });
        } else {
            res.status(400).json({ 
                success: false, 
                error: `Failed to mark brick ${brickId} as sold` 
            });
        }
    } catch (error) {
        console.error('Error in test endpoint:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Supporters endpoint for Hall of Fame
app.get('/supporters', (req, res) => {
    try {
        const { getBricks } = require('./brickWallState');
        const bricks = getBricks();
        const soldBricks = bricks.filter(brick => brick.sold);
        
        // Group bricks by wallet address (for now, using placeholder data)
        // In the future, this will come from actual purchase records
        const supporters = [];
        
        soldBricks.forEach((brick, index) => {
            // Create a unique supporter ID for each brick
            const supporterId = `Supporter_${brick.id.toString().padStart(3, '0')}`;
            
            supporters.push({
                walletAddress: supporterId,
                brickId: brick.id,
                purchaseDate: brick.soldAt || new Date().toISOString(),
                contribution: 50, // Each brick costs $50
                metadataUri: brick.metadataUri
            });
        });
        
        res.json({
            totalSupporters: supporters.length,
            totalRevenue: supporters.length * 50,
            supporters: supporters
        });
    } catch (error) {
        console.error('Error fetching supporters:', error);
        res.status(500).json({ error: 'Failed to fetch supporters: ' + error.message });
    }
});

// Debug endpoint to see all bricks and their status
app.get('/debug-bricks', (req, res) => {
    try {
        const { getBricks, getBrickStats } = require('./brickWallState');
        const bricks = getBricks();
        const stats = getBrickStats();
        
        // Show first 5 bricks and last 5 bricks for debugging
        const firstFive = bricks.slice(0, 5);
        const lastFive = bricks.slice(-5);
        
        res.json({
            totalBricks: bricks.length,
            stats: stats,
            firstFive: firstFive,
            lastFive: lastFive,
            soldBricks: bricks.filter(b => b.sold).length,
            availableBricks: bricks.filter(b => !b.sold).length
        });
    } catch (error) {
        console.error('Error in debug endpoint:', error);
        res.status(500).json({ error: 'Debug endpoint failed: ' + error.message });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '2.0.0',
        system: 'MetaBricks Mystery System',
        features: [
            '432 Brick Support',
            'NFT Minting',
            'Stripe Integration',
            'Threshold-based Perk Reveals',
            'Sequential Minting (1-432)'
        ],
        ipfs: {
            hash: 'bafybeihkspp2kxsz4moylkgjpkdwm4sbafqluqmtzh3hy7x42jhvx6n5ym',
            gateway: 'https://gateway.pinata.cloud/ipfs'
        }
    });
});

app.listen(port, () => {
    console.log(`MetaBricks backend server running on port ${port}`);
    console.log(`🎲 Mystery System: Active with 432 bricks`);
    console.log(`🌐 IPFS Hash: bafybeihkspp2kxsz4moylkgjpkdwm4sbafzjvx6n5ym`);
    console.log(`💰 Pricing: All bricks $50 (mystery box approach)`);
    console.log(`🎁 Perks: Revealed at completion thresholds`);
    
    // Stripe status
    if (process.env.STRIPE_SECRET_KEY) {
        const isTest = process.env.STRIPE_SECRET_KEY.startsWith('sk_test_');
        console.log(`💳 Stripe: ${isTest ? 'TEST' : 'LIVE'} mode configured`);
    } else {
        console.log(`❌ Stripe: Not configured - set STRIPE_SECRET_KEY`);
    }
    
    if (process.env.STRIPE_WEBHOOK_SECRET) {
        console.log(`🔗 Webhook: Configured for payment processing`);
    } else {
        console.log(`⚠️ Webhook: STRIPE_WEBHOOK_SECRET not set`);
    }
});
