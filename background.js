// Terms Guardian - Background Service Worker

// Store analysis results keyed by tab ID
const analysisCache = new Map();

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ANALYSIS_COMPLETE') {
    // Store analysis results from content script
    const tabId = sender.tab?.id;
    if (tabId) {
      analysisCache.set(tabId, message.data);
      // Update badge to show risk level
      updateBadge(tabId, message.data.overallRisk);
    }
    sendResponse({ success: true });
  }
  
  if (message.type === 'GET_ANALYSIS') {
    // Popup requesting analysis results
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0]?.id;
      const results = tabId ? analysisCache.get(tabId) : null;
      sendResponse({ results });
    });
    return true; // Keep channel open for async response
  }
  
  if (message.type === 'TRIGGER_ANALYSIS') {
    // Manual trigger from popup
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'ANALYZE_PAGE' });
      }
    });
    sendResponse({ success: true });
  }
  
  if (message.type === 'OPEN_RESULTS') {
    // Open results page in new tab
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tabId = tabs[0]?.id;
      const results = tabId ? analysisCache.get(tabId) : null;
      
      if (results) {
        // Store results in session storage for the results page to access
        await chrome.storage.session.set({ 
          currentAnalysis: results,
          sourceUrl: tabs[0].url,
          sourceTitle: tabs[0].title
        });
        
        // Open results page
        chrome.tabs.create({
          url: chrome.runtime.getURL('results/results.html')
        });
      }
    });
    sendResponse({ success: true });
  }
  
  return true;
});

// Update extension badge based on risk level
function updateBadge(tabId, riskLevel) {
  const badges = {
    high: { text: '!', color: '#dc2626' },
    medium: { text: '?', color: '#f59e0b' },
    low: { text: '✓', color: '#16a34a' },
    none: { text: '', color: '#6b7280' }
  };
  
  const badge = badges[riskLevel] || badges.none;
  
  chrome.action.setBadgeText({ tabId, text: badge.text });
  chrome.action.setBadgeBackgroundColor({ tabId, color: badge.color });
}

// Clean up cache when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  analysisCache.delete(tabId);
});

console.log('Terms Guardian background service worker loaded');
