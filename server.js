const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Stripe = require('stripe');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize Stripe
const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_REPLACE_ME');
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_REPLACE_ME';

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
        const { brickId, price, metadataUri, walletAddress } = req.body;
        
        // If brickId is not provided, try to extract it from metadataUri or use a default
        let actualBrickId = brickId;
        let actualPrice = price;
        
        if (!actualBrickId && metadataUri) {
            // Try to extract brick ID from metadataUri
            const match = metadataUri.match(/(\d+)\.json$/);
            if (match) {
                actualBrickId = parseInt(match[1]);
            }
        }
        
        if (!actualPrice) {
            // All bricks now cost $50
            actualPrice = 50;
        }
        
        if (!actualBrickId) {
            return res.status(400).json({ error: 'Missing brickId' });
        }
        
        // Validate brick ID is within range
        if (actualBrickId < 1 || actualBrickId > 432) {
            return res.status(400).json({ error: 'Invalid brick ID. Must be between 1 and 432.' });
        }
        
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `MetaBrick #${actualBrickId}`,
                            description: `MetaBrick NFT - ${actualBrickId}`,
                        },
                        unit_amount: actualPrice * 100, // Convert to cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:4200'}/cancel`,
            metadata: {
                brickId: actualBrickId.toString(),
                metadataUri: metadataUri || '',
                walletAddress: walletAddress || ''
            }
        });

        res.json({ id: session.id });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ error: 'Failed to create checkout session' });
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
            paymentStatus: session.payment_status
        });
        
        if (brickId) {
            try {
                const success = markBrickAsSold(brickId);
                if (success) {
                    console.log(`🎉 Brick ${brickId} successfully marked as sold`);
                } else {
                    console.error(`❌ Failed to mark brick ${brickId} as sold`);
                }
            } catch (error) {
                console.error('❌ Error marking brick as sold:', error);
            }
        } else {
            console.warn('⚠️ No brickId found in session metadata');
        }
    } else {
        console.log('ℹ️ Webhook event type not handled:', event.type);
    }

    res.json({ received: true });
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
    console.log(`🌐 IPFS Hash: bafybeihkspp2kxsz4moylkgjpkdwm4sbafqluqmtzh3hy7x42jhvx6n5ym`);
    console.log(`💰 Pricing: All bricks $50 (mystery box approach)`);
    console.log(`🎁 Perks: Revealed at completion thresholds`);
});
