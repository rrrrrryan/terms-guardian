// Terms Guardian - Results Page Script

document.addEventListener('DOMContentLoaded', async () => {
  // Get analysis data from storage
  const { currentAnalysis, sourceUrl, sourceTitle } = await chrome.storage.session.get([
    'currentAnalysis',
    'sourceUrl', 
    'sourceTitle'
  ]);
  
  const pageSource = document.getElementById('pageSource');
  const main = document.getElementById('main');
  
  // Show source page info
  if (sourceUrl) {
    const displayUrl = new URL(sourceUrl).hostname;
    pageSource.innerHTML = `
      Analyzed: <a href="${sourceUrl}" target="_blank" title="${sourceTitle || sourceUrl}">${sourceTitle || displayUrl}</a>
    `;
  }
  
  if (!currentAnalysis || !currentAnalysis.success) {
    main.innerHTML = `
      <div class="no-results">
        <h2>No Analysis Available</h2>
        <p>${currentAnalysis?.error || 'Navigate to a Terms & Conditions or Privacy Policy page and click the extension to analyze it.'}</p>
      </div>
    `;
    return;
  }
  
  renderAnalysis(currentAnalysis);
});

function renderAnalysis(data) {
  const main = document.getElementById('main');
  
  const riskLabels = {
    high: '⚠️ High Risk Detected',
    medium: '⚡ Medium Risk',
    low: '✅ Low Risk'
  };
  
  let html = '';
  
  // Risk Summary Card
  html += `
    <div class="risk-summary risk-${data.overallRisk}">
      <div class="risk-header">
        <div class="risk-badge ${data.overallRisk}">
          ${riskLabels[data.overallRisk] || 'Unknown Risk'}
        </div>
        <div class="risk-stats">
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
      </div>
    </div>
  `;
  
  // Red Flags Section
  if (data.redFlags && data.redFlags.length > 0) {
    html += `
      <section class="red-flags-section">
        <h2 class="section-title">🚨 Major Concerns</h2>
        <div class="red-flags-grid">
          ${data.redFlags.map(flag => `
            <div class="red-flag-card severity-${flag.severity}">
              <div class="red-flag-header">
                <span class="red-flag-icon">${flag.severity === 'high' ? '🔴' : '🟡'}</span>
                <span class="red-flag-title">${escapeHtml(flag.title)}</span>
              </div>
              <p class="red-flag-description">${escapeHtml(flag.description)}</p>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }
  
  // Clause-by-Clause Analysis
  html += `
    <section class="clauses-section">
      <h2 class="section-title">📋 Clause-by-Clause Analysis</h2>
      ${data.clauses?.map((clause, i) => renderClauseCard(clause, i)).join('') || '<p>No clauses analyzed.</p>'}
    </section>
  `;
  
  main.innerHTML = html;
  
  // Add click handlers for expandable clauses
  document.querySelectorAll('.clause-header').forEach(header => {
    header.addEventListener('click', () => {
      header.closest('.clause-card').classList.toggle('expanded');
    });
  });
}

function renderClauseCard(clause, index) {
  const riskIndicators = {
    good: '🟢',
    bad: '🔴',
    concerning: '🟡',
    neutral: '⚪'
  };
  
  const indicator = riskIndicators[clause.risk] || riskIndicators.neutral;
  
  const categories = clause.categories?.map(cat => 
    `<span class="category-tag">${cat.icon} ${cat.label}</span>`
  ).join('') || '';
  
  const redFlagTags = clause.redFlags?.map(flag => 
    `<span class="flag-tag red">🔴 ${escapeHtml(flag.title)}</span>`
  ).join('') || '';
  
  const greenFlagTags = clause.greenFlags?.map(flag => 
    `<span class="flag-tag green">✅ ${escapeHtml(flag.title)}</span>`
  ).join('') || '';
  
  return `
    <div class="clause-card risk-${clause.risk}">
      <div class="clause-header">
        <span class="clause-indicator">${indicator}</span>
        <div class="clause-meta">
          ${categories ? `<div class="clause-categories">${categories}</div>` : ''}
          <p class="clause-summary">${escapeHtml(clause.summary) || 'Standard legal clause.'}</p>
        </div>
        <span class="clause-toggle">▼</span>
      </div>
      <div class="clause-body">
        <div class="clause-text">${escapeHtml(clause.text)}</div>
        ${(redFlagTags || greenFlagTags) ? `
          <div class="clause-flags">
            ${redFlagTags}
            ${greenFlagTags}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
