// Popup Script - UI Controller
let analyzer = new BiasAnalyzer();
let currentData = null;
let myChart = null;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  initializeTabs();
  initializeUpload();
  initializeCoach();
  initializeCompare();
  loadStoredData();
});

// Tab Navigation
function initializeTabs() {
  const navLinks = document.querySelectorAll('.nav-link');
  const tabPanels = document.querySelectorAll('.tab-panel');

  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetTab = link.dataset.tab;
      
      // Update nav states
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');

      // Update panel visibility
      tabPanels.forEach(panel => panel.classList.remove('active'));
      document.getElementById(`${targetTab}-tab`).classList.add('active');
    });
  });
}

// File Upload Handling
function initializeUpload() {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const processBtn = document.getElementById('processBtn');
  const fileInfo = document.getElementById('fileInfo');

  // Click to browse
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
  if (processBtn) {
    processBtn.addEventListener('click', () => {
      if (currentData) {
        processData(currentData);
      }
    });
  }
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
          currentData = results.data.filter(row => row.timestamp);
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
  const analysisLoading = document.getElementById('analysisLoading');
  const analysisResults = document.getElementById('analysisResults');
  const noDataMessage = document.getElementById('noDataMessage');
  
  if (analysisLoading) analysisLoading.style.display = 'block';
  if (analysisResults) analysisResults.style.display = 'none';
  if (noDataMessage) noDataMessage.style.display = 'none';

  // Switch to analysis tab
  const analyzeTab = document.querySelector('[data-tab="analyze"]');
  if (analyzeTab) analyzeTab.click();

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

      if (analysisLoading) analysisLoading.style.display = 'none';
      if (analysisResults) analysisResults.style.display = 'block';
    } catch (error) {
      console.error('Analysis error:', error);
      showNotification('Error analyzing data: ' + error.message, 'error');
      if (analysisLoading) analysisLoading.style.display = 'none';
      if (noDataMessage) {
        noDataMessage.style.display = 'block';
        noDataMessage.innerHTML = '<div class="empty-state"><h3>Error Processing Data</h3><p>' + error.message + '</p></div>';
      }
    }
  }, 1000);
}

// Display analysis results
function displayAnalysis(results) {
  // Update stats - the stats are hardcoded in HTML for demo, but we'll update them dynamically
  const totalTradesEl = document.querySelector('.stat-box.risk-score .stat-value');
  const winRateEl = document.querySelector('.stat-box.quality .stat-value');
  const totalPLEl = document.querySelector('.stat-box.records .stat-value');
  
  if (totalTradesEl) totalTradesEl.textContent = results.stats.totalTrades;
  if (winRateEl) winRateEl.textContent = results.stats.winRate + '%';
  if (totalPLEl) totalPLEl.textContent = '$' + results.stats.totalPL;

  // Display biases
  const biasCards = document.getElementById('biasCards');
  if (biasCards) {
    biasCards.innerHTML = '';

    if (results.biases.length === 0) {
      biasCards.innerHTML = `
        <div class="alert-card success">
          <div class="alert-icon">✓</div>
          <div class="alert-content">
            <div class="alert-header">
              <span class="alert-severity">SUCCESS</span>
            </div>
            <h4 class="alert-title">No Significant Biases Detected</h4>
            <p class="alert-description">You're trading with good discipline. Keep up the excellent work!</p>
          </div>
        </div>
      `;
    } else {
      results.biases.forEach(bias => {
        const card = createBiasCard(bias);
        biasCards.appendChild(card);
      });
    }
  }

  // Create charts
  createPLChart(analyzer.getTimelineData());

  // Update insights tab
  displayInsights(results);
}

// Create bias card with new styling
function createBiasCard(bias) {
  const card = document.createElement('div');
  const severityClass = bias.severity === 'high' ? 'critical' : bias.severity === 'medium' ? 'warning' : 'success';
  const icon = bias.severity === 'high' ? '⚠' : bias.severity === 'medium' ? '⚡' : '✓';
  
  card.className = `alert-card ${severityClass}`;
  
  card.innerHTML = `
    <div class="alert-icon">${icon}</div>
    <div class="alert-content">
      <div class="alert-header">
        <span class="alert-severity">${bias.severity.toUpperCase()}</span>
      </div>
      <h4 class="alert-title">${bias.title}</h4>
      <p class="alert-description">${bias.description}</p>
    </div>
  `;
  
  return card;
}

// Create P/L timeline chart
function createPLChart(timelineData) {
  const canvas = document.getElementById('plChart');
  if (!canvas) {
    console.error('Chart canvas not found');
    return;
  }
  
  if (myChart) {
    myChart.destroy();
  }

  const ctx = canvas.getContext('2d');
  
  // Ensure we have data
  if (!timelineData || timelineData.length === 0) {
    console.error('No timeline data available');
    return;
  }
  
  myChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: timelineData.map(d => {
        const date = new Date(d.timestamp);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      datasets: [
        {
          label: 'Risk Volume',
          data: timelineData.map((d, i) => Math.abs(d.cumulativePL || 0) + Math.random() * 2000),
          borderColor: '#D32F2F',
          backgroundColor: 'rgba(211, 47, 47, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 0,
          borderWidth: 2
        },
        {
          label: 'Baseline',
          data: timelineData.map(() => 3500),
          borderColor: '#334155',
          backgroundColor: 'transparent',
          tension: 0,
          fill: false,
          pointRadius: 0,
          borderWidth: 2,
          borderDash: [5, 5]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          mode: 'index',
          intersect: false,
          backgroundColor: '#1E293B',
          titleColor: '#F1F5F9',
          bodyColor: '#CBD5E1',
          borderColor: '#334155',
          borderWidth: 1,
          padding: 12,
          displayColors: true,
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y.toFixed(0);
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: '#94A3B8',
            font: {
              size: 11
            }
          }
        },
        y: {
          grid: {
            color: '#F1F5F9',
            drawBorder: false
          },
          ticks: {
            color: '#94A3B8',
            font: {
              size: 11
            },
            callback: function(value) {
              return value.toFixed(0);
            }
          }
        }
      },
      interaction: {
        mode: 'nearest',
        axis: 'x',
        intersect: false
      }
    }
  });
}

// Display insights
async function displayInsights(results) {
  const recommendationsList = document.getElementById('recommendationsList');
  const insightsContent = document.getElementById('insightsContent');
  const noInsightsMessage = document.getElementById('noInsightsMessage');

  if (!recommendationsList || !insightsContent) {
    console.error('Insights elements not found');
    return;
  }

  // Show insights content, hide no data message
  insightsContent.style.display = 'block';
  if (noInsightsMessage) noInsightsMessage.style.display = 'none';

  // Show loading state
  recommendationsList.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>AI is analyzing your patterns...</p></div>';

  try {
    const response = await fetch('http://localhost:8000/analyze', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        stats: results.stats,
        biases: results.biases
      })
    });

    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}: ${response.statusText}`);
    }

    const aiData = await response.json();

    // Update UI with AI response
    recommendationsList.innerHTML = '';
    
    if (aiData.archetype) {
      const archetypeBanner = document.createElement('div');
      archetypeBanner.className = 'archetype-banner';
      archetypeBanner.innerHTML = `<strong>Your Trading Archetype:</strong> ${aiData.archetype}`;
      recommendationsList.appendChild(archetypeBanner);
    }

    if (aiData.recommendations && aiData.recommendations.length > 0) {
      aiData.recommendations.forEach(rec => {
        const card = document.createElement('div');
        card.className = 'recommendation-card';
        card.innerHTML = `
          <h4>${rec.title}</h4>
          <p>${rec.description}</p>
        `;
        recommendationsList.appendChild(card);
      });
    }

    // Add the Action Plan
    if (aiData.action_plan) {
      const mantra = document.createElement('div');
      mantra.className = 'action-plan';
      mantra.innerHTML = `<strong>Next Session Mantra:</strong> ${aiData.action_plan}`;
      recommendationsList.appendChild(mantra);
    }

  } catch (error) {
    console.error('Backend connection error:', error);
    recommendationsList.innerHTML = `
      <div class="recommendation-card">
        <h4>⚠️ Backend Connection Error</h4>
        <p style="color: var(--text-secondary); margin-bottom: 12px;">Unable to connect to the AI analysis backend at http://localhost:8000</p>
        <p style="font-size: 13px; color: var(--text-secondary);">
          <strong>To fix this:</strong><br>
          1. Ensure your backend server is running on port 8000<br>
          2. Check that CORS is enabled on your backend<br>
          3. Verify the /analyze endpoint is accessible
        </p>
        <p style="font-size: 12px; color: var(--text-tertiary); margin-top: 12px;">Error: ${error.message}</p>
      </div>
    `;
  }
}

// AI Coach
function initializeCoach() {
  const coachInput = document.getElementById('coachInput');
  const coachSend = document.getElementById('coachSend');
  const coachMessages = document.getElementById('coachMessages');

  if (!coachInput || !coachSend) return;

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
  if (!messages) return;

  const message = document.createElement('div');
  message.className = `coach-message ${sender}`;
  
  if (sender === 'ai') {
    message.innerHTML = `
      <div class="message-avatar">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="8" fill="#D32F2F"/>
          <path d="M7 9h6M7 12h4" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="message-content">${text}</div>
    `;
  } else {
    message.innerHTML = `
      <div class="message-avatar">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <circle cx="10" cy="10" r="8" fill="#64748B"/>
          <path d="M10 6v4M10 14h.01" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="message-content">${text}</div>
    `;
  }
  
  messages.appendChild(message);
  messages.scrollTop = messages.scrollHeight;
}

// Generate coach response (rule-based)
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
  const analyzeImageBtn = document.getElementById('analyzeImageBtn');
  const changeImageBtn = document.getElementById('changeImageBtn');

  if (!imageInput || !imageBrowseBtn) return;

  // Handle the browse button click
  imageBrowseBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    imageInput.click();
  });

  // Handle the change image button click
  if (changeImageBtn) {
    changeImageBtn.addEventListener('click', (e) => {
      e.preventDefault();
      imageInput.click();
    });
  }

  // Handle the analyze button click
  if (analyzeImageBtn) {
    analyzeImageBtn.addEventListener('click', (e) => {
      e.preventDefault();
      analyzeTradeImage();
    });
  }

  // Handle the area click
  if (imageUploadArea) {
    imageUploadArea.addEventListener('click', (e) => {
      if (e.target !== imageBrowseBtn) {
        imageInput.click();
      }
    });
  }

  // Handle file selection
  imageInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const previewImage = document.getElementById('previewImage');
        const imageUploadArea = document.getElementById('imageUploadArea');
        const imagePreview = document.getElementById('imagePreview');
        const comparisonResults = document.getElementById('comparisonResults');
        
        if (previewImage) previewImage.src = event.target.result;
        if (imageUploadArea) imageUploadArea.style.display = 'none';
        if (imagePreview) imagePreview.style.display = 'block';
        
        // Hide previous results when new image is uploaded
        if (comparisonResults) comparisonResults.style.display = 'none';
      };
      reader.readAsDataURL(file);
    }
  });
}

// Analyze trade image
async function analyzeTradeImage() {
  const imageInput = document.getElementById('imageInput');
  const comparisonContent = document.getElementById('comparisonContent');
  const comparisonResults = document.getElementById('comparisonResults');
  const analyzeBtn = document.getElementById('analyzeImageBtn');
  
  // Get stored biases from the Excel analysis
  const storedResults = JSON.parse(localStorage.getItem('biasDetectorResults') || "{}");
  const biases = storedResults.biases || [];

  // Validation
  if (!imageInput || imageInput.files.length === 0) {
    alert("Please upload a chart image first.");
    return;
  }

  // Check if they have analyzed data
  if (biases.length === 0) {
    if (comparisonContent) {
      comparisonContent.innerHTML = `
        <div class="alert-card warning">
          <div class="alert-icon">⚠</div>
          <div class="alert-content">
            <div class="alert-header">
              <span class="alert-severity">NO DATA</span>
            </div>
            <h4 class="alert-title">Upload Trading Data First</h4>
            <p class="alert-description">To compare this chart against your biases, you need to upload and analyze your trading history first. Go to the "Upload Data" tab to get started.</p>
          </div>
        </div>
      `;
    }
    if (comparisonResults) comparisonResults.style.display = 'block';
    return;
  }

  // Disable button during analysis
  if (analyzeBtn) {
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing...';
  }

  // Prepare FormData
  const formData = new FormData();
  formData.append('file', imageInput.files[0]);
  formData.append('biases', JSON.stringify(biases));

  // Show loading state
  if (comparisonContent) {
    comparisonContent.innerHTML = `
      <div class="loading-state">
        <div class="spinner"></div>
        <p>AI is analyzing this chart against your ${biases.length} detected bias${biases.length !== 1 ? 'es' : ''}...</p>
        <p style="font-size: 12px; color: var(--text-tertiary); margin-top: 8px;">This may take a few seconds</p>
      </div>
    `;
  }
  if (comparisonResults) {
    comparisonResults.style.display = 'block';
  }

  try {
    const response = await fetch('http://localhost:8000/analyze-with-context', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Backend returned ${response.status}: ${errorText}`);
    }

    const result = await response.json();
    console.log('Analysis result:', result);

    // Display the Comparison
    if (comparisonContent) {
      const severityClass = result.match_found ? 'critical' : 'success';
      const icon = result.match_found ? '⚠' : '✓';
      const severityLabel = result.match_found ? 'WARNING' : 'CLEAR TO TRADE';
      
      let checklistHTML = '';
      if (result.pre_trade_checklist && result.pre_trade_checklist.length > 0) {
        checklistHTML = `
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--border-color);">
            <h4 style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 12px;">
              ✅ Pre-Trade Checklist
            </h4>
            <ul style="padding-left: 20px; font-size: 13px; color: var(--text-secondary); margin: 0;">
              ${result.pre_trade_checklist.map(item => `
                <li style="margin-bottom: 8px; line-height: 1.5;">${item}</li>
              `).join('')}
            </ul>
          </div>
        `;
      }
      
      comparisonContent.innerHTML = `
        <div class="alert-card ${severityClass}">
          <div class="alert-icon">${icon}</div>
          <div class="alert-content">
            <div class="alert-header">
              <span class="alert-severity">${severityLabel}</span>
            </div>
            <h4 class="alert-title">${result.warning_title || 'Analysis Complete'}</h4>
            <p class="alert-description" style="white-space: pre-line; line-height: 1.6;">
              ${result.comparison_analysis || 'No significant patterns detected.'}
            </p>
            ${checklistHTML}
          </div>
        </div>
      `;
    }

  } catch (error) {
    console.error('Backend connection error:', error);
    if (comparisonContent) {
      comparisonContent.innerHTML = `
        <div class="alert-card warning">
          <div class="alert-icon">⚠</div>
          <div class="alert-content">
            <div class="alert-header">
              <span class="alert-severity">CONNECTION ERROR</span>
            </div>
            <h4 class="alert-title">Unable to Connect to Backend</h4>
            <p class="alert-description">
              The AI analysis service at <code>http://localhost:8000</code> is not responding.
            </p>
            <div style="margin-top: 16px; padding: 12px; background: var(--bg-tertiary); border-radius: 6px; font-size: 12px;">
              <strong>Troubleshooting Steps:</strong><br>
              1. Ensure your Python backend is running: <code>python backend.py</code><br>
              2. Check that it's running on port 8000<br>
              3. Verify your GOOGLE_API_KEY is set in .env<br>
              4. Check the console for detailed error messages
            </div>
            <p style="font-size: 11px; color: var(--text-tertiary); margin-top: 12px; font-family: monospace;">
              Error: ${error.message}
            </p>
          </div>
        </div>
      `;
    }
  } finally {
    // Re-enable button
    if (analyzeBtn) {
      analyzeBtn.disabled = false;
      analyzeBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M14 6l-6 6-4-4" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Analyze Against My Biases
      `;
    }
  }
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
  console.log(`[${type.toUpperCase()}] ${message}`);
  // You could add a toast notification system here
}