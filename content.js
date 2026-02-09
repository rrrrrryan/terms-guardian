// Terms Guardian - Content Script
// Detects T&C/Privacy Policy pages and extracts text for analysis

(function() {
  'use strict';
  
  // URL patterns that indicate legal pages
  const URL_PATTERNS = [
    /\/terms/i,
    /\/tos/i,
    /\/privacy/i,
    /\/legal/i,
    /\/eula/i,
    /\/user-agreement/i,
    /\/conditions/i,
    /\/policy/i,
    /\/gdpr/i,
    /\/data-protection/i,
    /\/cookie/i
  ];
  
  // Title patterns
  const TITLE_PATTERNS = [
    /terms\s*(of\s*)?(service|use|conditions)/i,
    /privacy\s*policy/i,
    /user\s*agreement/i,
    /legal\s*(notice|terms)/i,
    /data\s*(protection|privacy)/i,
    /cookie\s*policy/i,
    /eula/i
  ];
  
  // Check if current page is likely a T&C or Privacy Policy
  function isLegalPage() {
    const url = window.location.href.toLowerCase();
    const title = document.title.toLowerCase();
    
    // Check URL patterns
    for (const pattern of URL_PATTERNS) {
      if (pattern.test(url)) return true;
    }
    
    // Check title patterns
    for (const pattern of TITLE_PATTERNS) {
      if (pattern.test(title)) return true;
    }
    
    // Check for common heading text
    const headings = document.querySelectorAll('h1, h2');
    for (const h of headings) {
      const text = h.textContent.toLowerCase();
      if (/terms\s*(of\s*)?(service|use|conditions)/i.test(text)) return true;
      if (/privacy\s*policy/i.test(text)) return true;
      if (/user\s*agreement/i.test(text)) return true;
    }
    
    return false;
  }
  
  // Extract main content text from the page
  function extractText() {
    // Try to find the main content container
    const selectors = [
      'article',
      'main',
      '[role="main"]',
      '.terms-content',
      '.privacy-content',
      '.legal-content',
      '.content',
      '#content',
      '.post-content',
      '.entry-content'
    ];
    
    let container = null;
    for (const selector of selectors) {
      container = document.querySelector(selector);
      if (container && container.textContent.length > 500) break;
    }
    
    // Fallback to body
    if (!container) {
      container = document.body;
    }
    
    // Clone and clean the container
    const clone = container.cloneNode(true);
    
    // Remove scripts, styles, nav, footer, etc.
    const removeSelectors = [
      'script', 'style', 'nav', 'footer', 'header',
      '.nav', '.footer', '.header', '.sidebar',
      '.menu', '.navigation', '.cookie-banner',
      '[role="navigation"]', '[role="banner"]'
    ];
    
    for (const sel of removeSelectors) {
      clone.querySelectorAll(sel).forEach(el => el.remove());
    }
    
    return clone.textContent
      .replace(/\s+/g, ' ')
      .trim();
  }
  
  // Split text into clauses/sections
  function parseIntoClauses(text) {
    // Split by numbered sections, headers, or paragraph breaks
    const clausePatterns = [
      /(?:^|\n)\s*\d+\.\s+/g,           // "1. ", "2. "
      /(?:^|\n)\s*[A-Z][A-Z\s]{2,}:/g,  // "DATA COLLECTION:"
      /(?:^|\n)\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s*\n/g, // Title Case Headers
    ];
    
    let clauses = [];
    let currentText = text;
    
    // Try to split by patterns
    for (const pattern of clausePatterns) {
      const parts = currentText.split(pattern);
      if (parts.length > 3) {
        clauses = parts.filter(p => p.trim().length > 50);
        break;
      }
    }
    
    // If no good splits, chunk by paragraph
    if (clauses.length < 3) {
      clauses = text.split(/\n\n+/)
        .filter(p => p.trim().length > 50);
    }
    
    // If still not enough, chunk by sentences (aim for ~200 chars each)
    if (clauses.length < 3) {
      const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
      clauses = [];
      let current = '';
      
      for (const sentence of sentences) {
        current += sentence;
        if (current.length > 200) {
          clauses.push(current.trim());
          current = '';
        }
      }
      if (current.trim()) clauses.push(current.trim());
    }
    
    return clauses.slice(0, 50); // Limit to 50 clauses for performance
  }
  
  // Pattern-based clause classifier
  const CLAUSE_PATTERNS = {
    data_collection: {
      patterns: [
        /collect\s+(information|data|your)/i,
        /gather\s+(information|data)/i,
        /information\s+we\s+(collect|gather|receive)/i,
        /personal\s+(data|information)/i,
        /usage\s+data/i,
        /cookies?\s+(and|we|are)/i,
        /tracking\s+(technologies|pixels)/i,
        /device\s+information/i,
        /ip\s+address/i,
        /location\s+data/i
      ],
      label: 'Data Collection',
      icon: '📊'
    },
    data_sharing: {
      patterns: [
        /share\s+(your\s+)?(information|data|personal)/i,
        /third\s+part(y|ies)/i,
        /partners?\s+(and|may|will)/i,
        /service\s+providers?/i,
        /affiliates?/i,
        /advertisers?/i,
        /sell\s+(your\s+)?(data|information|personal)/i,
        /disclose\s+(your\s+)?(information|data)/i,
        /transfer\s+(your\s+)?(data|information)/i
      ],
      label: 'Data Sharing',
      icon: '🔄'
    },
    content_license: {
      patterns: [
        /license\s+to\s+(use|access|your)/i,
        /grant\s+(us|the company)\s+a/i,
        /irrevocable/i,
        /perpetual\s+(license|right)/i,
        /worldwide\s+(license|right)/i,
        /royalty-free/i,
        /sublicens(e|able)/i,
        /user\s+(content|generated|submissions?)/i,
        /intellectual\s+property/i,
        /copyright/i
      ],
      label: 'Content License',
      icon: '📝'
    },
    arbitration: {
      patterns: [
        /arbitration/i,
        /class\s+action\s+waiver/i,
        /waive\s+(your\s+)?right\s+to/i,
        /binding\s+arbitration/i,
        /dispute\s+resolution/i,
        /jury\s+trial\s+waiver/i,
        /individual\s+basis/i,
        /small\s+claims\s+court/i
      ],
      label: 'Arbitration & Legal',
      icon: '⚖️'
    },
    termination: {
      patterns: [
        /terminat(e|ion)/i,
        /suspend\s+(your\s+)?account/i,
        /delete\s+(your\s+)?account/i,
        /cancel\s+(your\s+)?(account|subscription)/i,
        /right\s+to\s+(terminate|suspend)/i,
        /at\s+(our\s+)?sole\s+discretion/i,
        /without\s+(prior\s+)?notice/i,
        /any\s+reason\s+or\s+no\s+reason/i
      ],
      label: 'Account Termination',
      icon: '🚫'
    },
    data_retention: {
      patterns: [
        /retain\s+(your\s+)?(data|information)/i,
        /retention\s+(period|policy)/i,
        /delete\s+(your\s+)?(data|information)/i,
        /how\s+long\s+we\s+keep/i,
        /store\s+(your\s+)?(data|information)/i,
        /right\s+to\s+(deletion|erasure|be\s+forgotten)/i,
        /data\s+retention/i
      ],
      label: 'Data Retention',
      icon: '🗃️'
    },
    changes: {
      patterns: [
        /modify\s+(these\s+)?terms/i,
        /change\s+(these\s+)?terms/i,
        /update\s+(these\s+)?terms/i,
        /revise\s+(these\s+)?terms/i,
        /amend\s+(these\s+)?terms/i,
        /right\s+to\s+(modify|change|update)/i,
        /without\s+(prior\s+)?notice/i,
        /continued\s+use\s+(constitutes|means)/i
      ],
      label: 'Changes to Terms',
      icon: '📋'
    },
    liability: {
      patterns: [
        /limitation\s+of\s+liability/i,
        /liability\s+(is\s+)?limited/i,
        /not\s+(be\s+)?(liable|responsible)/i,
        /as\s+is/i,
        /no\s+warrant(y|ies)/i,
        /disclaim/i,
        /indirect\s+(damages|losses)/i,
        /consequential\s+damages/i,
        /maximum\s+liability/i
      ],
      label: 'Liability Limitations',
      icon: '🛡️'
    }
  };
  
  // Red flag patterns (concerning clauses)
  const RED_FLAGS = [
    {
      pattern: /sell\s+(your\s+)?(personal\s+)?(data|information)/i,
      title: 'Data Selling',
      description: 'This service may sell your personal data to third parties.',
      severity: 'high'
    },
    {
      pattern: /binding\s+arbitration/i,
      title: 'Binding Arbitration',
      description: 'You waive your right to sue in court and must use arbitration.',
      severity: 'high'
    },
    {
      pattern: /class\s+action\s+waiver/i,
      title: 'Class Action Waiver',
      description: 'You cannot join class action lawsuits against this company.',
      severity: 'high'
    },
    {
      pattern: /perpetual\s*(,|\s)*(irrevocable\s*,?\s*)*(worldwide\s*,?\s*)?license/i,
      title: 'Perpetual Content License',
      description: 'They keep permanent rights to your content, even after you leave.',
      severity: 'high'
    },
    {
      pattern: /(no|cannot)\s+(right\s+to\s+)?(delete|erasure|be\s+forgotten)/i,
      title: 'No Deletion Rights',
      description: 'You may not be able to delete your data from their systems.',
      severity: 'high'
    },
    {
      pattern: /terminate\s+(your\s+)?(account\s+)?at\s+(our\s+)?sole\s+discretion/i,
      title: 'Arbitrary Termination',
      description: 'They can terminate your account for any reason without explanation.',
      severity: 'medium'
    },
    {
      pattern: /modify\s+(these\s+)?terms\s+at\s+any\s+time\s+without\s+(prior\s+)?notice/i,
      title: 'Unilateral Changes',
      description: 'Terms can change without notifying you.',
      severity: 'medium'
    },
    {
      pattern: /share\s+(your\s+)?(data|information)\s+with\s+advertis/i,
      title: 'Ad Partner Sharing',
      description: 'Your data may be shared with advertising companies.',
      severity: 'medium'
    },
    {
      pattern: /unlimited\s+license/i,
      title: 'Unlimited Content License',
      description: 'They claim very broad rights over your content.',
      severity: 'medium'
    },
    {
      pattern: /not\s+(be\s+)?(liable|responsible)\s+for\s+any/i,
      title: 'Broad Liability Disclaimer',
      description: 'Very broad limitation on their responsibility.',
      severity: 'low'
    }
  ];
  
  // Green flag patterns (user-friendly clauses)
  const GREEN_FLAGS = [
    {
      pattern: /right\s+to\s+(delete|erasure|be\s+forgotten)/i,
      title: 'Deletion Rights',
      description: 'You can request deletion of your data.'
    },
    {
      pattern: /do\s+not\s+sell/i,
      title: 'No Data Selling',
      description: 'They explicitly state they don\'t sell your data.'
    },
    {
      pattern: /encrypt(ed|ion)/i,
      title: 'Encryption',
      description: 'Your data is encrypted for security.'
    },
    {
      pattern: /notify\s+(you\s+)?(of\s+)?(any\s+)?changes/i,
      title: 'Change Notification',
      description: 'They will notify you when terms change.'
    },
    {
      pattern: /opt\s*-?\s*out/i,
      title: 'Opt-Out Options',
      description: 'You have options to opt out of certain data uses.'
    },
    {
      pattern: /30\s*(-|\s)?day\s+(notice|period)/i,
      title: 'Notice Period',
      description: 'They provide advance notice before changes take effect.'
    }
  ];
  
  // Classify a single clause
  function classifyClause(clauseText) {
    const results = {
      text: clauseText.substring(0, 500) + (clauseText.length > 500 ? '...' : ''),
      fullText: clauseText,
      categories: [],
      redFlags: [],
      greenFlags: [],
      risk: 'neutral'
    };
    
    // Classify by category
    for (const [key, config] of Object.entries(CLAUSE_PATTERNS)) {
      for (const pattern of config.patterns) {
        if (pattern.test(clauseText)) {
          if (!results.categories.find(c => c.key === key)) {
            results.categories.push({
              key,
              label: config.label,
              icon: config.icon
            });
          }
          break;
        }
      }
    }
    
    // Check for red flags
    for (const flag of RED_FLAGS) {
      if (flag.pattern.test(clauseText)) {
        results.redFlags.push(flag);
        results.risk = flag.severity === 'high' ? 'bad' : 
                       (results.risk !== 'bad' ? 'concerning' : results.risk);
      }
    }
    
    // Check for green flags
    for (const flag of GREEN_FLAGS) {
      if (flag.pattern.test(clauseText)) {
        results.greenFlags.push(flag);
        if (results.risk === 'neutral') {
          results.risk = 'good';
        }
      }
    }
    
    return results;
  }
  
  // Generate plain English summary for a clause
  function generateSummary(clause) {
    const summaries = [];
    
    for (const flag of clause.redFlags) {
      summaries.push(`⚠️ ${flag.description}`);
    }
    
    for (const flag of clause.greenFlags) {
      summaries.push(`✅ ${flag.description}`);
    }
    
    if (summaries.length === 0 && clause.categories.length > 0) {
      const cat = clause.categories[0];
      const genericSummaries = {
        data_collection: 'Describes what information they collect about you.',
        data_sharing: 'Explains how your data may be shared with others.',
        content_license: 'Defines rights over content you create or upload.',
        arbitration: 'Covers legal dispute resolution procedures.',
        termination: 'Describes how accounts can be closed.',
        data_retention: 'Explains how long your data is kept.',
        changes: 'Describes how terms may be updated.',
        liability: 'Limits their legal responsibility.'
      };
      summaries.push(genericSummaries[cat.key] || 'Standard legal clause.');
    }
    
    return summaries.join(' ');
  }
  
  // Main analysis function
  function analyzeDocument() {
    const text = extractText();
    
    if (text.length < 500) {
      return {
        success: false,
        error: 'Not enough text content found on this page.',
        overallRisk: 'none'
      };
    }
    
    const clauses = parseIntoClauses(text);
    const analyzedClauses = clauses.map(clauseText => {
      const clause = classifyClause(clauseText);
      clause.summary = generateSummary(clause);
      return clause;
    });
    
    // Aggregate red flags
    const allRedFlags = [];
    const seenFlags = new Set();
    
    for (const clause of analyzedClauses) {
      for (const flag of clause.redFlags) {
        if (!seenFlags.has(flag.title)) {
          seenFlags.add(flag.title);
          allRedFlags.push(flag);
        }
      }
    }
    
    // Calculate overall risk
    const highCount = allRedFlags.filter(f => f.severity === 'high').length;
    const mediumCount = allRedFlags.filter(f => f.severity === 'medium').length;
    
    let overallRisk = 'low';
    if (highCount >= 2 || (highCount >= 1 && mediumCount >= 2)) {
      overallRisk = 'high';
    } else if (highCount >= 1 || mediumCount >= 2) {
      overallRisk = 'medium';
    }
    
    // Count by category
    const categoryCounts = {};
    for (const clause of analyzedClauses) {
      for (const cat of clause.categories) {
        categoryCounts[cat.key] = (categoryCounts[cat.key] || 0) + 1;
      }
    }
    
    return {
      success: true,
      overallRisk,
      redFlags: allRedFlags,
      clauses: analyzedClauses,
      categoryCounts,
      stats: {
        totalClauses: clauses.length,
        goodClauses: analyzedClauses.filter(c => c.risk === 'good').length,
        badClauses: analyzedClauses.filter(c => c.risk === 'bad' || c.risk === 'concerning').length,
        neutralClauses: analyzedClauses.filter(c => c.risk === 'neutral').length
      },
      extractedAt: new Date().toISOString(),
      pageTitle: document.title,
      pageUrl: window.location.href
    };
  }
  
  // Listen for analysis requests from popup/background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'ANALYZE_PAGE') {
      const results = analyzeDocument();
      chrome.runtime.sendMessage({
        type: 'ANALYSIS_COMPLETE',
        data: results
      });
      sendResponse({ success: true, results });
    }
    return true;
  });
  
  // Auto-analyze if we detect a legal page
  if (isLegalPage()) {
    // Small delay to ensure page is fully loaded
    setTimeout(() => {
      const results = analyzeDocument();
      if (results.success) {
        chrome.runtime.sendMessage({
          type: 'ANALYSIS_COMPLETE',
          data: results
        });
      }
    }, 1000);
  }
  
  console.log('Terms Guardian content script loaded');
})();
