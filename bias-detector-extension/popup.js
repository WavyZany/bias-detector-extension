// Popup Script - UI Controller
let analyzer = new BiasAnalyzer();
let currentData = null;
let myChart = null;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  initializeTabs();
  initializeUpload();
  initializeForm();
  initializeCoach();
  initializeCompare();
  loadStoredData();
});

// Tab Navigation
function initializeTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.dataset.tab;
      
      // Update button states
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      // Update content visibility
      tabContents.forEach(content => content.classList.remove('active'));
      document.getElementById(`${targetTab}-tab`).classList.add('active');
    });
  });
}

// File Upload Handling
function initializeUpload() {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const browseBtn = document.getElementById('browseBtn');
  const processBtn = document.getElementById('processBtn');
  const fileInfo = document.getElementById('fileInfo');

  // Click to browse
  browseBtn.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('click', () => fileInput.click());

  // Drag and drop
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  });

  // File input change
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  });

  // Process button
  processBtn.addEventListener('click', () => {
    if (currentData) {
      processData(currentData);
    }
  });
}

// Handle file upload
function handleFile(file) {
  const fileName = document.getElementById('fileName');
  const fileSize = document.getElementById('fileSize');
  const fileInfo = document.getElementById('fileInfo');

  fileName.textContent = file.name;
  fileSize.textContent = formatFileSize(file.size);
  fileInfo.style.display = 'flex';

  const reader = new FileReader();

  if (file.name.endsWith('.csv')) {
    reader.onload = (e) => {
      Papa.parse(e.target.result, {
        header: true,
        dynamicTyping: true,
        complete: (results) => {
          currentData = results.data.filter(row => row.timestamp); // Remove empty rows
          showNotification('CSV loaded successfully!', 'success');
        },
        error: (error) => {
          showNotification('Error parsing CSV: ' + error.message, 'error');
        }
      });
    };
    reader.readAsText(file);
  } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        currentData = XLSX.utils.sheet_to_json(firstSheet);
        showNotification('Excel loaded successfully!', 'success');
      } catch (error) {
        showNotification('Error parsing Excel: ' + error.message, 'error');
      }
    };
    reader.readAsArrayBuffer(file);
  } else {
    showNotification('Please upload a CSV or Excel file', 'error');
  }
}

// Process and analyze data
function processData(data) {
  document.getElementById('analysisLoading').style.display = 'block';
  document.getElementById('analysisResults').style.display = 'none';
  document.getElementById('noDataMessage').style.display = 'none';

  // Switch to analysis tab
  document.querySelector('[data-tab="analyze"]').click();

  // Simulate processing delay for better UX
  setTimeout(() => {
    try {
      // Normalize data format
      const normalizedData = data.map(row => ({
        timestamp: row.timestamp || row.Timestamp || row.date || row.Date,
        action: (row.action || row.Action || row.type || row.Type || '').toUpperCase(),
        asset: row.asset || row.Asset || row.symbol || row.Symbol,
        quantity: parseFloat(row.quantity || row.Quantity || row.qty || 0),
        entryPrice: parseFloat(row.entryPrice || row.entry_price || row['Entry Price'] || row.price || 0),
        exitPrice: parseFloat(row.exitPrice || row.exit_price || row['Exit Price'] || 0),
        profitLoss: parseFloat(row.profitLoss || row.profit_loss || row['P/L'] || row.pl || 0),
        balance: parseFloat(row.balance || row.Balance || row.account_balance || 0)
      }));

      analyzer.loadTrades(normalizedData);
      const results = analyzer.analyze();

      // Store results
      storeData(normalizedData, results);

      // Display results
      displayAnalysis(results);

      document.getElementById('analysisLoading').style.display = 'none';
      document.getElementById('analysisResults').style.display = 'block';
    } catch (error) {
      console.error('Analysis error:', error);
      showNotification('Error analyzing data: ' + error.message, 'error');
      document.getElementById('analysisLoading').style.display = 'none';
    }
  }, 1000);
}

// Display analysis results
function displayAnalysis(results) {
  // Update stats
  document.getElementById('totalTrades').textContent = results.stats.totalTrades;
  document.getElementById('winRate').textContent = results.stats.winRate + '%';
  document.getElementById('totalPL').textContent = '$' + results.stats.totalPL;
  document.getElementById('avgTradeSize').textContent = '$' + results.stats.avgTradeSize;

  // Display biases
  const biasCards = document.getElementById('biasCards');
  biasCards.innerHTML = '';

  if (results.biases.length === 0) {
    biasCards.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: var(--space-lg);">🎉 No significant biases detected! You\'re trading with good discipline.</p>';
  } else {
    results.biases.forEach(bias => {
      const card = createBiasCard(bias);
      biasCards.appendChild(card);
    });
  }

  // Create charts
  createPLChart(analyzer.getTimelineData());
  createHeatmap(analyzer.getHeatmapData());

  // Update insights tab
  displayInsights(results);
}

// Create bias card
function createBiasCard(bias) {
  const card = document.createElement('div');
  card.className = `bias-card ${bias.severity}-severity`;
  
  card.innerHTML = `
    <div class="bias-header">
      <div class="bias-title">${bias.title}</div>
      <span class="bias-severity ${bias.severity}">${bias.severity.toUpperCase()}</span>
    </div>
    <div class="bias-description">${bias.description}</div>
    <div class="bias-stats">
      ${Object.entries(bias.stats).map(([key, value]) => `
        <div class="bias-stat">
          <div class="bias-stat-label">${key}</div>
          <div class="bias-stat-value">${value}</div>
        </div>
      `).join('')}
    </div>
  `;
  
  return card;
}

// Create P/L timeline chart
function createPLChart(timelineData) {
  const ctx = document.getElementById('plChart').getContext('2d');
  
  if (myChart) {
    myChart.destroy();
  }

  myChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timelineData.map(d => d.timestamp.toLocaleDateString()),
      datasets: [{
        label: 'Cumulative P/L',
        data: timelineData.map(d => d.cumulativePL),
        borderColor: '#0052CC',
        backgroundColor: 'rgba(0, 82, 204, 0.1)',
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          ticks: {
            callback: function(value) {
              return '$' + value.toFixed(0);
            }
          }
        }
      }
    }
  });
}

// Create heatmap
function createHeatmap(heatmapData) {
  const heatmap = document.getElementById('heatmap');
  heatmap.innerHTML = '';

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const maxValue = Math.max(...heatmapData.flat());

  heatmapData.forEach((dayData, dayIndex) => {
    dayData.forEach((count, hour) => {
      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      const intensity = maxValue > 0 ? count / maxValue : 0;
      const color = intensity > 0 
        ? `rgba(0, 82, 204, ${0.2 + intensity * 0.8})` 
        : 'rgba(0, 0, 0, 0.05)';
      cell.style.backgroundColor = color;
      cell.title = `${days[dayIndex]} ${hour}:00 - ${count} trades`;
      heatmap.appendChild(cell);
    });
  });
}

// Display insights
async function displayInsights(results) {
  const recommendationsList = document.getElementById('recommendationsList');
  const insightsContent = document.getElementById('insightsContent');

  // Show loading state
  recommendationsList.innerHTML = '<div class="loading">Gemini is analyzing your patterns...</div>';
  insightsContent.style.display = 'block';

  try {
    const response = await fetch('http://localhost:8000/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stats: results.stats,
        biases: results.biases
      })
    });

    const aiData = await response.json();

    // Update UI with Gemini's response
    recommendationsList.innerHTML = `
      <div class="archetype-banner">
        <strong>Your Archetype:</strong> ${aiData.archetype}
      </div>
    `;

    aiData.recommendations.forEach(rec => {
      const card = document.createElement('div');
      card.className = 'recommendation-card';
      card.innerHTML = `
        <h4>${rec.title}</h4>
        <p>${rec.description}</p>
      `;
      recommendationsList.appendChild(card);
    });

    // Add the Action Plan
    const mantra = document.createElement('div');
    mantra.className = 'action-plan';
    mantra.innerHTML = `<strong>Next Session Mantra:</strong> ${aiData.action_plan}`;
    recommendationsList.appendChild(mantra);

  } catch (error) {
    recommendationsList.innerHTML = '<p>Error connecting to AI backend.</p>';
    console.error(error);
  }
}

// Manual trade form
function initializeForm() {
  const form = document.getElementById('tradeForm');
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const trade = {
      timestamp: document.getElementById('timestamp').value,
      action: document.getElementById('action').value,
      asset: document.getElementById('asset').value,
      quantity: document.getElementById('quantity').value,
      entryPrice: document.getElementById('entryPrice').value,
      exitPrice: document.getElementById('exitPrice').value || document.getElementById('entryPrice').value,
      profitLoss: document.getElementById('profitLoss').value,
      balance: document.getElementById('balance').value
    };

    // Add to current data
    if (!currentData) {
      currentData = [];
    }
    currentData.push(trade);

    // Store and process
    processData(currentData);
    
    form.reset();
    showNotification('Trade added successfully!', 'success');
  });
}

// AI Coach
function initializeCoach() {
  const coachInput = document.getElementById('coachInput');
  const coachSend = document.getElementById('coachSend');
  const coachMessages = document.getElementById('coachMessages');

  const sendMessage = () => {
    const message = coachInput.value.trim();
    if (!message) return;

    // Add user message
    addCoachMessage(message, 'user');
    coachInput.value = '';

    // Simulate AI response
    setTimeout(() => {
      const response = generateCoachResponse(message);
      addCoachMessage(response, 'ai');
    }, 500);
  };

  coachSend.addEventListener('click', sendMessage);
  coachInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });
}

// Add coach message
function addCoachMessage(text, sender) {
  const messages = document.getElementById('coachMessages');
  const message = document.createElement('div');
  message.className = `coach-message ${sender}`;
  message.textContent = text;
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

// Generate coach response (simple rule-based)
function generateCoachResponse(question) {
  const q = question.toLowerCase();
  
  if (q.includes('stop loss') || q.includes('risk')) {
    return "Set your stop-loss at 1.5-2x your profit target. For example, if targeting $100 profit, risk no more than $50-67. This maintains a healthy risk-reward ratio.";
  } else if (q.includes('position size') || q.includes('how much')) {
    return "Risk only 1-2% of your account per trade. If you have $10,000, risk $100-200 per trade. This protects you from devastating losses.";
  } else if (q.includes('when to trade') || q.includes('timing')) {
    return "Trade during high-volume hours (9:30-11:30 AM and 2:30-4:00 PM EST) for better liquidity. Avoid the first 15 minutes unless you're very experienced.";
  } else if (q.includes('bias') || q.includes('emotion')) {
    return "Emotional trading is your biggest enemy. Use a checklist before every trade, take breaks after losses, and never trade when angry or overly excited.";
  } else if (q.includes('improve') || q.includes('better')) {
    return "Focus on these three things: 1) Keep a detailed trading journal, 2) Review your losing trades to learn from mistakes, 3) Practice patience and wait for high-probability setups.";
  } else {
    return "Great question! The key to successful trading is discipline, risk management, and continuous learning. What specific aspect would you like to improve?";
  }
}

// Compare section
function initializeCompare() {
  const imageUploadArea = document.getElementById('imageUploadArea');
  const imageInput = document.getElementById('imageInput');
  const imageBrowseBtn = document.getElementById('imageBrowseBtn');
  const imagePreview = document.getElementById('imagePreview');
  const previewImage = document.getElementById('previewImage');
  const analyzeImageBtn = document.getElementById('analyzeImageBtn');

  imageBrowseBtn.addEventListener('click', () => imageInput.click());
  imageUploadArea.addEventListener('click', () => imageInput.click());

  imageInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = (e) => {
        previewImage.src = e.target.result;
        imageUploadArea.style.display = 'none';
        imagePreview.style.display = 'block';
      };
      
      reader.readAsDataURL(file);
    }
  });

  analyzeImageBtn.addEventListener('click', () => {
    analyzeTradeImage();
  });
}

// Analyze trade image (mock implementation)
function analyzeTradeImage() {
  const comparisonResults = document.getElementById('comparisonResults');
  const comparisonContent = document.getElementById('comparisonContent');

  // Get current biases
  const storedResults = localStorage.getItem('biasDetectorResults');
  let biases = [];
  
  if (storedResults) {
    const results = JSON.parse(storedResults);
    biases = results.biases || [];
  }

  comparisonContent.innerHTML = `
    <div class="pattern-card">
      <h4>⚠️ Risk Assessment</h4>
      <p>Based on your historical trading patterns, here are the risks for this potential trade:</p>
    </div>
    ${biases.map(bias => `
      <div class="pattern-card" style="border-left-color: ${
        bias.severity === 'high' ? 'var(--danger)' : 
        bias.severity === 'medium' ? 'var(--warning)' : 
        'var(--info)'
      }">
        <h4>${bias.title} - Watch out!</h4>
        <p>You have a ${bias.severity} tendency for ${bias.type.replace('_', ' ')}. Consider whether this trade might trigger that pattern.</p>
      </div>
    `).join('')}
    <div class="recommendation-card">
      <h4>💡 Recommendation</h4>
      <p>Before entering this trade, ask yourself: Am I following my trading plan? Is my position size appropriate? Have I set my stop-loss?</p>
    </div>
  `;

  comparisonResults.style.display = 'block';
}

// Storage functions
function storeData(trades, results) {
  localStorage.setItem('biasDetectorTrades', JSON.stringify(trades));
  localStorage.setItem('biasDetectorResults', JSON.stringify(results));
}

function loadStoredData() {
  const storedTrades = localStorage.getItem('biasDetectorTrades');
  const storedResults = localStorage.getItem('biasDetectorResults');

  if (storedTrades && storedResults) {
    currentData = JSON.parse(storedTrades);
    const results = JSON.parse(storedResults);
    
    analyzer.loadTrades(currentData);
    displayAnalysis(results);
  }
}

// Utility functions
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function showNotification(message, type) {
  // Simple console notification for now
  console.log(`[${type.toUpperCase()}] ${message}`);
  
  // You could add a toast notification system here
  alert(message);
}
