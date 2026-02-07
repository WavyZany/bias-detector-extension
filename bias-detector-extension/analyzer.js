// Bias Analyzer - Core Analysis Engine
class BiasAnalyzer {
  constructor() {
    this.trades = [];
    this.biases = [];
    this.stats = {};
  }

  // Load and parse trading data
  loadTrades(trades) {
    this.trades = trades.map(trade => ({
      ...trade,
      timestamp: new Date(trade.timestamp),
      profitLoss: parseFloat(trade.profitLoss || 0),
      entryPrice: parseFloat(trade.entryPrice || 0),
      exitPrice: parseFloat(trade.exitPrice || 0),
      quantity: parseInt(trade.quantity || 0),
      balance: parseFloat(trade.balance || 0)
    }));
    
    // Sort by timestamp
    this.trades.sort((a, b) => a.timestamp - b.timestamp);
  }

  // Main analysis function
  analyze() {
    if (this.trades.length === 0) {
      return { biases: [], stats: {}, recommendations: [] };
    }

    // Calculate basic statistics
    this.calculateStats();

    // Detect biases
    this.biases = [];
    this.detectOvertrading();
    this.detectLossAversion();
    this.detectRevengeTrading();
    this.detectRecencyBias();
    this.detectConfirmationBias();

    // Generate recommendations
    const recommendations = this.generateRecommendations();

    return {
      biases: this.biases,
      stats: this.stats,
      recommendations,
      patterns: this.identifyPatterns()
    };
  }

  // Calculate trading statistics
  calculateStats() {
    const totalTrades = this.trades.length;
    const winningTrades = this.trades.filter(t => t.profitLoss > 0).length;
    const losingTrades = this.trades.filter(t => t.profitLoss < 0).length;
    
    const totalPL = this.trades.reduce((sum, t) => sum + t.profitLoss, 0);
    const avgWin = winningTrades > 0 
      ? this.trades.filter(t => t.profitLoss > 0).reduce((sum, t) => sum + t.profitLoss, 0) / winningTrades 
      : 0;
    const avgLoss = losingTrades > 0
      ? Math.abs(this.trades.filter(t => t.profitLoss < 0).reduce((sum, t) => sum + t.profitLoss, 0) / losingTrades)
      : 0;
    
    const avgTradeSize = this.trades.reduce((sum, t) => sum + (t.entryPrice * t.quantity), 0) / totalTrades;
    const maxBalance = Math.max(...this.trades.map(t => t.balance));
    const avgBalance = this.trades.reduce((sum, t) => sum + t.balance, 0) / totalTrades;

    this.stats = {
      totalTrades,
      winningTrades,
      losingTrades,
      winRate: totalTrades > 0 ? (winningTrades / totalTrades * 100).toFixed(1) : 0,
      totalPL: totalPL.toFixed(2),
      avgWin: avgWin.toFixed(2),
      avgLoss: avgLoss.toFixed(2),
      avgTradeSize: avgTradeSize.toFixed(2),
      profitFactor: avgLoss > 0 ? (avgWin / avgLoss).toFixed(2) : 0,
      maxBalance: maxBalance.toFixed(2),
      avgBalance: avgBalance.toFixed(2)
    };
  }

  // Detect Overtrading Bias
  detectOvertrading() {
    const totalTrades = this.trades.length;
    const avgBalance = parseFloat(this.stats.avgBalance);
    
    // Calculate trades per day
    const firstDate = this.trades[0].timestamp;
    const lastDate = this.trades[this.trades.length - 1].timestamp;
    const daysDiff = Math.max(1, (lastDate - firstDate) / (1000 * 60 * 60 * 24));
    const tradesPerDay = totalTrades / daysDiff;

    // Detect time-based clustering (trades within 1 hour)
    let clusteredTrades = 0;
    for (let i = 1; i < this.trades.length; i++) {
      const timeDiff = (this.trades[i].timestamp - this.trades[i-1].timestamp) / (1000 * 60);
      if (timeDiff <= 60) {
        clusteredTrades++;
      }
    }
    const clusterRate = (clusteredTrades / totalTrades * 100);

    // Detect trading after big wins/losses
    let tradingAfterBigMoves = 0;
    for (let i = 1; i < this.trades.length; i++) {
      const prevPL = Math.abs(this.trades[i-1].profitLoss);
      const prevBalance = this.trades[i-1].balance;
      if (prevPL > prevBalance * 0.05) { // 5% of balance
        const timeDiff = (this.trades[i].timestamp - this.trades[i-1].timestamp) / (1000 * 60);
        if (timeDiff <= 120) { // Within 2 hours
          tradingAfterBigMoves++;
        }
      }
    }

    // Determine severity
    let severity = 'low';
    let score = 0;
    
    if (tradesPerDay > 10) score += 3;
    else if (tradesPerDay > 5) score += 2;
    else if (tradesPerDay > 3) score += 1;

    if (clusterRate > 40) score += 3;
    else if (clusterRate > 25) score += 2;
    else if (clusterRate > 15) score += 1;

    if (tradingAfterBigMoves > totalTrades * 0.3) score += 2;
    else if (tradingAfterBigMoves > totalTrades * 0.15) score += 1;

    if (score >= 6) severity = 'high';
    else if (score >= 3) severity = 'medium';

    if (score > 0) {
      this.biases.push({
        type: 'overtrading',
        title: 'Overtrading Pattern Detected',
        severity,
        description: `You're averaging ${tradesPerDay.toFixed(1)} trades per day with ${clusterRate.toFixed(1)}% of trades clustered within 1 hour of each other. This suggests potential overtrading driven by impulsiveness rather than strategy.`,
        stats: {
          'Trades/Day': tradesPerDay.toFixed(1),
          'Clustered Trades': `${clusterRate.toFixed(1)}%`,
          'Trades After Big Moves': tradingAfterBigMoves
        },
        impact: score
      });
    }
  }

  // Detect Loss Aversion Bias
  detectLossAversion() {
    const winningTrades = this.trades.filter(t => t.profitLoss > 0);
    const losingTrades = this.trades.filter(t => t.profitLoss < 0);

    if (winningTrades.length === 0 || losingTrades.length === 0) return;

    const avgWin = parseFloat(this.stats.avgWin);
    const avgLoss = parseFloat(this.stats.avgLoss);
    const profitFactor = parseFloat(this.stats.profitFactor);

    // Calculate hold times (if exit prices available)
    const winHoldTimes = [];
    const lossHoldTimes = [];

    // Estimate hold time based on position sequences
    for (let i = 0; i < this.trades.length - 1; i++) {
      const currentTrade = this.trades[i];
      const nextTrade = this.trades[i + 1];
      
      if (currentTrade.asset === nextTrade.asset && 
          currentTrade.action !== nextTrade.action) {
        const holdTime = (nextTrade.timestamp - currentTrade.timestamp) / (1000 * 60 * 60); // hours
        if (currentTrade.profitLoss > 0) {
          winHoldTimes.push(holdTime);
        } else if (currentTrade.profitLoss < 0) {
          lossHoldTimes.push(holdTime);
        }
      }
    }

    const avgWinHold = winHoldTimes.length > 0 
      ? winHoldTimes.reduce((a, b) => a + b, 0) / winHoldTimes.length 
      : 0;
    const avgLossHold = lossHoldTimes.length > 0
      ? lossHoldTimes.reduce((a, b) => a + b, 0) / lossHoldTimes.length
      : 0;

    let severity = 'low';
    let score = 0;

    // Check if losses are held longer
    if (avgLossHold > avgWinHold * 1.5) score += 3;
    else if (avgLossHold > avgWinHold * 1.2) score += 2;
    else if (avgLossHold > avgWinHold) score += 1;

    // Check if average loss is bigger than average win
    if (avgLoss > avgWin * 1.5) score += 3;
    else if (avgLoss > avgWin * 1.2) score += 2;
    else if (avgLoss > avgWin) score += 1;

    // Check profit factor
    if (profitFactor < 0.7) score += 2;
    else if (profitFactor < 1) score += 1;

    if (score >= 5) severity = 'high';
    else if (score >= 3) severity = 'medium';

    if (score > 0) {
      this.biases.push({
        type: 'loss_aversion',
        title: 'Loss Aversion Detected',
        severity,
        description: `Your average loss ($${avgLoss}) exceeds your average win ($${avgWin}), and you tend to hold losing positions ${avgLossHold > avgWinHold ? 'longer' : ''} than winning ones. This classic loss aversion pattern suggests fear is overriding rational decision-making.`,
        stats: {
          'Avg Win': `$${avgWin}`,
          'Avg Loss': `$${avgLoss}`,
          'Profit Factor': profitFactor,
          'Avg Win Hold': avgWinHold > 0 ? `${avgWinHold.toFixed(1)}h` : 'N/A',
          'Avg Loss Hold': avgLossHold > 0 ? `${avgLossHold.toFixed(1)}h` : 'N/A'
        },
        impact: score
      });
    }
  }

  // Detect Revenge Trading
  detectRevengeTrading() {
    if (this.trades.length < 3) return;

    let revengePatterns = 0;
    let totalIncreases = 0;

    for (let i = 2; i < this.trades.length; i++) {
      const prevTrade = this.trades[i - 1];
      const currentTrade = this.trades[i];
      
      // Check if previous trade was a loss
      if (prevTrade.profitLoss < 0) {
        const prevSize = prevTrade.entryPrice * prevTrade.quantity;
        const currentSize = currentTrade.entryPrice * currentTrade.quantity;
        const sizeIncrease = ((currentSize - prevSize) / prevSize) * 100;
        
        // Check if next trade is significantly larger
        if (sizeIncrease > 30) {
          revengePatterns++;
          totalIncreases += sizeIncrease;
        }

        // Check time between trades (revenge trading is usually quick)
        const timeDiff = (currentTrade.timestamp - prevTrade.timestamp) / (1000 * 60);
        if (timeDiff < 30 && sizeIncrease > 15) {
          revengePatterns++;
        }
      }
    }

    const revengeRate = (revengePatterns / this.trades.length * 100);
    const avgIncrease = revengePatterns > 0 ? totalIncreases / revengePatterns : 0;

    let severity = 'low';
    let score = 0;

    if (revengeRate > 20) score += 3;
    else if (revengeRate > 10) score += 2;
    else if (revengeRate > 5) score += 1;

    if (avgIncrease > 100) score += 3;
    else if (avgIncrease > 50) score += 2;
    else if (avgIncrease > 30) score += 1;

    if (score >= 5) severity = 'high';
    else if (score >= 3) severity = 'medium';

    if (score > 0) {
      this.biases.push({
        type: 'revenge_trading',
        title: 'Revenge Trading Pattern',
        severity,
        description: `Detected ${revengePatterns} instances of significantly increased position sizes (avg ${avgIncrease.toFixed(1)}% increase) immediately following losses. This emotional reaction often compounds losses rather than recovering them.`,
        stats: {
          'Revenge Patterns': revengePatterns,
          'Revenge Rate': `${revengeRate.toFixed(1)}%`,
          'Avg Size Increase': `${avgIncrease.toFixed(1)}%`
        },
        impact: score
      });
    }
  }

  // Detect Recency Bias
  detectRecencyBias() {
    if (this.trades.length < 10) return;

    // Split trades into recent and older
    const recentCount = Math.floor(this.trades.length * 0.3);
    const recentTrades = this.trades.slice(-recentCount);
    const olderTrades = this.trades.slice(0, -recentCount);

    const recentWinRate = recentTrades.filter(t => t.profitLoss > 0).length / recentTrades.length;
    const olderWinRate = olderTrades.filter(t => t.profitLoss > 0).length / olderTrades.length;

    const recentAvgSize = recentTrades.reduce((sum, t) => sum + (t.entryPrice * t.quantity), 0) / recentTrades.length;
    const olderAvgSize = olderTrades.reduce((sum, t) => sum + (t.entryPrice * t.quantity), 0) / olderTrades.length;

    let score = 0;
    let severity = 'low';

    // Check if recent performance affects position sizing
    if (recentWinRate > 0.6 && recentAvgSize > olderAvgSize * 1.4) {
      score += 3; // Overconfidence after wins
    } else if (recentWinRate < 0.4 && recentAvgSize < olderAvgSize * 0.7) {
      score += 3; // Excessive caution after losses
    }

    if (score >= 3) severity = 'medium';

    if (score > 0) {
      const trend = recentAvgSize > olderAvgSize ? 'increasing' : 'decreasing';
      this.biases.push({
        type: 'recency_bias',
        title: 'Recency Bias Detected',
        severity,
        description: `Your recent ${recentWinRate > 0.5 ? 'wins' : 'losses'} appear to be influencing your position sizing, with trade sizes ${trend} by ${Math.abs((recentAvgSize / olderAvgSize - 1) * 100).toFixed(1)}%. Past performance doesn't guarantee future results.`,
        stats: {
          'Recent Win Rate': `${(recentWinRate * 100).toFixed(1)}%`,
          'Recent Avg Size': `$${recentAvgSize.toFixed(2)}`,
          'Previous Avg Size': `$${olderAvgSize.toFixed(2)}`
        },
        impact: score
      });
    }
  }

  // Detect Confirmation Bias (trading same assets repeatedly)
  detectConfirmationBias() {
    const assetCounts = {};
    this.trades.forEach(trade => {
      assetCounts[trade.asset] = (assetCounts[trade.asset] || 0) + 1;
    });

    const uniqueAssets = Object.keys(assetCounts).length;
    const totalTrades = this.trades.length;
    const concentrationRate = (1 - (uniqueAssets / totalTrades)) * 100;

    // Find most traded asset
    const mostTraded = Object.entries(assetCounts).sort((a, b) => b[1] - a[1])[0];
    const mostTradedPercentage = (mostTraded[1] / totalTrades * 100);

    let severity = 'low';
    let score = 0;

    if (mostTradedPercentage > 50) score += 3;
    else if (mostTradedPercentage > 35) score += 2;
    else if (mostTradedPercentage > 25) score += 1;

    if (uniqueAssets < totalTrades * 0.2) score += 2;
    else if (uniqueAssets < totalTrades * 0.4) score += 1;

    if (score >= 4) severity = 'high';
    else if (score >= 2) severity = 'medium';

    if (score > 0) {
      this.biases.push({
        type: 'confirmation_bias',
        title: 'Asset Concentration Pattern',
        severity,
        description: `You've traded ${mostTraded[0]} ${mostTraded[1]} times (${mostTradedPercentage.toFixed(1)}% of all trades), suggesting possible confirmation bias. Diversification could reduce risk and improve objectivity.`,
        stats: {
          'Unique Assets': uniqueAssets,
          'Most Traded': mostTraded[0],
          'Concentration': `${mostTradedPercentage.toFixed(1)}%`
        },
        impact: score
      });
    }
  }

  // Generate personalized recommendations
  generateRecommendations() {
    const recommendations = [];

    this.biases.forEach(bias => {
      switch (bias.type) {
        case 'overtrading':
          recommendations.push({
            title: 'Set Daily Trade Limits',
            description: 'Limit yourself to 3-5 high-quality trades per day. Quality over quantity leads to better risk-adjusted returns.',
            action: 'Create a daily trading journal and set alerts when approaching your limit.'
          });
          break;

        case 'loss_aversion':
          recommendations.push({
            title: 'Implement Strict Stop-Loss Rules',
            description: `Set stop-losses at 1.5x your target profit to maintain a healthy risk-reward ratio. Your current profit factor of ${this.stats.profitFactor} needs improvement.`,
            action: 'Use automated stop-loss orders and never override them emotionally.'
          });
          break;

        case 'revenge_trading':
          recommendations.push({
            title: 'Mandatory Cooling-Off Period',
            description: 'After any loss exceeding 2% of your balance, take a 24-hour break before your next trade.',
            action: 'Set calendar reminders and journal your emotions during the cooling-off period.'
          });
          break;

        case 'recency_bias':
          recommendations.push({
            title: 'Maintain Consistent Position Sizing',
            description: 'Use a fixed percentage of your account (1-2%) for position sizing regardless of recent performance.',
            action: 'Calculate position sizes based on account balance, not recent wins/losses.'
          });
          break;

        case 'confirmation_bias':
          recommendations.push({
            title: 'Diversify Your Watchlist',
            description: 'Research and trade at least 5-10 different assets to reduce concentration risk.',
            action: 'Create a rotation system ensuring you don\'t over-trade any single asset.'
          });
          break;
      }
    });

    // General recommendations based on stats
    if (parseFloat(this.stats.winRate) < 45) {
      recommendations.push({
        title: 'Focus on Trade Quality',
        description: `Your win rate of ${this.stats.winRate}% is below average. Focus on fewer, higher-probability setups.`,
        action: 'Review each trade against a documented checklist before entry.'
      });
    }

    return recommendations;
  }

  // Identify trading patterns
  identifyPatterns() {
    const patterns = [];

    // Time-of-day patterns
    const hourCounts = new Array(24).fill(0);
    this.trades.forEach(trade => {
      const hour = trade.timestamp.getHours();
      hourCounts[hour]++;
    });
    const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
    
    patterns.push({
      title: 'Peak Trading Hours',
      description: `You trade most frequently around ${peakHour}:00, accounting for ${(Math.max(...hourCounts) / this.trades.length * 100).toFixed(1)}% of your activity.`
    });

    // Winning vs Losing streaks
    let currentStreak = 0;
    let longestWinStreak = 0;
    let longestLossStreak = 0;

    this.trades.forEach(trade => {
      if (trade.profitLoss > 0) {
        currentStreak = currentStreak > 0 ? currentStreak + 1 : 1;
        longestWinStreak = Math.max(longestWinStreak, currentStreak);
      } else if (trade.profitLoss < 0) {
        currentStreak = currentStreak < 0 ? currentStreak - 1 : -1;
        longestLossStreak = Math.max(longestLossStreak, Math.abs(currentStreak));
      }
    });

    patterns.push({
      title: 'Performance Streaks',
      description: `Longest winning streak: ${longestWinStreak} trades. Longest losing streak: ${longestLossStreak} trades.`
    });

    // Volatility preference
    const avgPLVolatility = this.trades.reduce((sum, t) => sum + Math.abs(t.profitLoss), 0) / this.trades.length;
    patterns.push({
      title: 'Risk Profile',
      description: `Average P/L magnitude: $${avgPLVolatility.toFixed(2)}. ${avgPLVolatility > parseFloat(this.stats.avgBalance) * 0.03 ? 'You prefer high-volatility trades.' : 'You favor conservative, lower-volatility trades.'}`
    });

    return patterns;
  }

  // Get heatmap data for visualization
  getHeatmapData() {
    const heatmap = Array(7).fill(null).map(() => Array(24).fill(0));
    
    this.trades.forEach(trade => {
      const day = trade.timestamp.getDay();
      const hour = trade.timestamp.getHours();
      heatmap[day][hour]++;
    });

    return heatmap;
  }

  // Get P/L timeline data
  getTimelineData() {
    let cumulativePL = 0;
    return this.trades.map(trade => {
      cumulativePL += trade.profitLoss;
      return {
        timestamp: trade.timestamp,
        cumulativePL,
        pl: trade.profitLoss
      };
    });
  }
}

// Export for use in popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BiasAnalyzer;
}
