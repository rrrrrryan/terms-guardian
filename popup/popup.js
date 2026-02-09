// Terms Guardian - Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  const content = document.getElementById('content');
  
  // Request analysis results from background
  chrome.runtime.sendMessage({ type: 'GET_ANALYSIS' }, (response) => {
    if (response?.results) {
      renderResults(response.results);
    } else {
      renderNoAnalysis();
    }
  });
});

function renderResults(data) {
  const content = document.getElementById('content');
  
  if (!data.success) {
    renderNoAnalysis(data.error);
    return;
  }
  
  const riskLabels = {
    high: '⚠️ High Risk',
    medium: '⚡ Medium Risk',
    low: '✅ Low Risk',
    none: '❓ Unknown'
  };
  
  let html = `
    <div class="status-card risk-${data.overallRisk}">
      <div class="risk-badge ${data.overallRisk}">
        ${riskLabels[data.overallRisk] || riskLabels.none}
      </div>
      
      <div class="stats">
        <div class="stat bad">
          <div class="stat-number">${data.redFlags?.length || 0}</div>
          <div class="stat-label">Red Flags</div>
        </div>
        <div class="stat neutral">
          <div class="stat-number">${data.stats?.totalClauses || 0}</div>
          <div class="stat-label">Clauses</div>
        </div>
        <div class="stat good">
          <div class="stat-number">${data.stats?.goodClauses || 0}</div>
          <div class="stat-label">Good</div>
        </div>
      </div>
      
      ${data.redFlags?.length > 0 ? `
        <div class="red-flags">
          ${data.redFlags.slice(0, 3).map(flag => `
            <div class="red-flag">
              <span class="red-flag-icon">${flag.severity === 'high' ? '🔴' : '🟡'}</span>
              <div class="red-flag-text">
                <div class="red-flag-title">${flag.title}</div>
                ${flag.description}
              </div>
            </div>
          `).join('')}
          ${data.redFlags.length > 3 ? `
            <div class="red-flag" style="color: #9ca3af; justify-content: center;">
              +${data.redFlags.length - 3} more issues found
            </div>
          ` : ''}
        </div>
      ` : ''}
    </div>
    
    <div class="buttons">
      <button class="btn-primary" id="openResults">View Full Analysis</button>
      <button class="btn-secondary" id="reanalyze">Analyze Again</button>
    </div>
    
    <div class="page-info" title="${data.pageTitle || ''}">${truncate(data.pageTitle || 'Unknown page', 40)}</div>
  `;
  
  content.innerHTML = html;
  
  // Event handlers
  document.getElementById('openResults').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'OPEN_RESULTS' });
    window.close();
  });
  
  document.getElementById('reanalyze').addEventListener('click', () => {
    content.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <div>Analyzing page...</div>
      </div>
    `;
    chrome.runtime.sendMessage({ type: 'TRIGGER_ANALYSIS' });
    // Wait a bit then refresh
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'GET_ANALYSIS' }, (response) => {
        if (response?.results) {
          renderResults(response.results);
        }
      });
    }, 2000);
  });
}

function renderNoAnalysis(error) {
  const content = document.getElementById('content');
  
  content.innerHTML = `
    <div class="no-analysis">
      <p>${error || "No analysis available for this page. Click below to analyze it."}</p>
      <div class="buttons">
        <button class="btn-primary" id="analyze">🔍 Analyze This Page</button>
      </div>
    </div>
  `;
  
  document.getElementById('analyze').addEventListener('click', () => {
    content.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <div>Analyzing page...</div>
      </div>
    `;
    chrome.runtime.sendMessage({ type: 'TRIGGER_ANALYSIS' });
    // Wait then check for results
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: 'GET_ANALYSIS' }, (response) => {
        if (response?.results) {
          renderResults(response.results);
        } else {
          renderNoAnalysis("Could not analyze this page. It may not contain enough text content.");
        }
      });
    }, 2000);
  });
}

function truncate(str, len) {
  if (str.length <= len) return str;
  return str.substring(0, len - 3) + '...';
}
