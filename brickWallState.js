// Updated MetaBricks configuration with new randomized IPFS hash
const BRICK_CONFIG = {
    // New randomized MetaBricks IPFS hash
    IPFS_CID: 'bafybeihkspp2kxsz4moylkgjpkdwm4sbafqluqmtzh3hy7x42jhvx6n5ym',
    // All bricks cost the same for mystery box approach
    UNIFORM_PRICE: 50,
    // Total bricks in the wall
    TOTAL_BRICKS: 432,
    // Wall dimensions
    ROWS: 24,
    COLS: 18
};

// Generate all 432 bricks with mystery system
function generateAllBricks() {
    const bricks = [];
    
    for (let brickId = 1; brickId <= BRICK_CONFIG.TOTAL_BRICKS; brickId++) {
        // Calculate position on the wall
        const row = Math.floor((brickId - 1) / BRICK_CONFIG.COLS);
        const col = (brickId - 1) % BRICK_CONFIG.COLS;
        
        // All bricks have the same price for mystery box approach
        const brick = {
            id: brickId,
            // Mystery system - type will be revealed after purchase
            type: 'mystery',
            price: BRICK_CONFIG.UNIFORM_PRICE,
            sold: false,
            
            // Frontend expected properties
            name: `MetaBrick #${brickId}`,
            seriesNumber: brickId,
            mintPrice: `$${BRICK_CONFIG.UNIFORM_PRICE}`,
            
            // New metadata URI pointing to randomized IPFS folder
            metadataUri: `https://gateway.pinata.cloud/ipfs/${BRICK_CONFIG.IPFS_CID}/${brickId}.json`,
            
            // Position on the wall
            position: {
                row: row,
                col: col,
                display: `X${col + 1}, Y${row + 1}`
            },
            
            // Mystery system properties
            rarity: 'mystery', // Will be revealed after purchase
            perks: 'mystery',  // Will be revealed at thresholds
            guaranteedPerk: 'MetaBrick Keychain' // Only guaranteed perk
        };
        
        bricks.push(brick);
    }
    
    return bricks;
}

let bricks = generateAllBricks();

// Get all bricks
function getBricks() {
    return bricks;
}

// Get brick statistics
function getBrickStats() {
    const total = bricks.length;
    const sold = bricks.filter(brick => brick.sold).length;
    const available = total - sold;
    
    const stats = {
        total,
        sold,
        available,
        completionPercentage: Math.round((sold / total) * 100),
        revenue: sold * BRICK_CONFIG.UNIFORM_PRICE,
        mysterySystem: {
            description: 'All bricks cost $50 with mystery rarity and perks',
            guaranteedPerk: 'MetaBrick Keychain',
            perkRevealThresholds: [
                { percentage: 10, bricksRequired: 43, description: 'First exciting perks revealed' },
                { percentage: 25, bricksRequired: 108, description: 'Bronze and Silver API access' },
                { percentage: 50, bricksRequired: 216, description: 'Gold API and premium perks' },
                { percentage: 75, bricksRequired: 324, description: 'Advanced integration perks' },
                { percentage: 100, bricksRequired: 432, description: 'OASIS integration and early access' }
            ]
        }
    };
    
    return stats;
}

// Get brick by ID
function getBrickById(id) {
    return bricks.find(brick => brick.id === parseInt(id));
}

// Mark brick as sold
function markBrickAsSold(id) {
    const brick = getBrickById(id);
    if (brick) {
        brick.sold = true;
        brick.soldAt = new Date().toISOString();
        
        // Log the sale for tracking
        console.log(`🎉 MetaBrick #${id} sold for $${brick.price}!`);
        
        return true;
    }
    return false;
}

// Reset all bricks to unsold state
function resetBrickWall() {
    bricks.forEach(brick => {
        brick.sold = false;
        delete brick.soldAt;
    });
    console.log('🔄 MetaBricks wall reset - all bricks available for purchase');
}

// Get next available brick (for sequential minting)
function getNextAvailableBrick() {
    return bricks.find(brick => !brick.sold);
}

// Get completion milestone info
function getCompletionMilestone() {
    const stats = getBrickStats();
    const currentPercentage = stats.completionPercentage;
    
    // Find the next milestone
    const milestones = stats.mysterySystem.perkRevealThresholds;
    const nextMilestone = milestones.find(milestone => milestone.bricksRequired > stats.sold);
    
    return {
        currentPercentage,
        bricksSold: stats.sold,
        nextMilestone: nextMilestone || null,
        progressToNext: nextMilestone ? 
            Math.round(((stats.sold / nextMilestone.bricksRequired) * 100)) : 100
    };
}

module.exports = {
    getBricks,
    getBrickStats,
    getBrickById,
    markBrickAsSold,
    resetBrickWall,
    getNextAvailableBrick,
    getCompletionMilestone,
    BRICK_CONFIG
};
