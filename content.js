/**
 * Claude RTL — Hebrew Text Fixer v1.1
 *
 * ONLY targets Claude's response text in the chat area.
 * Does NOT touch sidebar, navigation, buttons, or UI elements.
 */

const HEBREW_REGEX = /[\u0590-\u05FF]/;
const HEBREW_THRESHOLD = 0.3;

// Track processed elements
const processed = new WeakSet();

/**
 * Check if text is predominantly Hebrew
 */
function isHebrew(text) {
  if (!text || text.trim().length < 2) return false;
  if (!HEBREW_REGEX.test(text)) return false;

  const letters = text.replace(/[\s\d\p{P}\p{S}]/gu, '');
  if (letters.length === 0) return false;

  const hebrewChars = (text.match(/[\u0590-\u05FF]/g) || []).length;
  return hebrewChars / letters.length >= HEBREW_THRESHOLD;
}

/**
 * Check if element is inside Claude's response area (not sidebar/nav/input)
 */
function isInChatResponse(el) {
  // Skip if inside sidebar, nav, header, footer, input areas
  if (el.closest('nav, aside, header, footer, button, a, [role="navigation"], [role="banner"], [role="complementary"], [contenteditable="true"], textarea, input')) {
    return false;
  }

  // Skip if inside the sidebar (Claude's left panel)
  if (el.closest('[class*="sidebar"], [class*="Sidebar"], [class*="nav"], [class*="Nav"]')) {
    return false;
  }

  // Skip if inside input/compose area
  if (el.closest('[class*="input"], [class*="Input"], [class*="compose"], [class*="Compose"], [class*="editor"], [class*="Editor"]')) {
    return false;
  }

  // Skip code blocks
  if (el.closest('pre, code, [class*="code"], [class*="Code"]')) {
    return false;
  }

  return true;
}

/**
 * Get direct text of element (not from children)
 */
function getDirectText(el) {
  let text = '';
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent;
    }
  }
  return text;
}

/**
 * Apply RTL to a single element
 */
function applyRTL(el) {
  if (processed.has(el)) return;
  if (!isInChatResponse(el)) return;

  const directText = getDirectText(el);
  const textToCheck = directText.trim().length > 2
    ? directText
    : (el.children.length <= 2 ? el.textContent : directText);

  if (isHebrew(textToCheck)) {
    el.setAttribute('dir', 'rtl');
    el.style.textAlign = 'right';
    processed.add(el);
  }
}

/**
 * Scan only text-level elements in the main chat area
 * Only p, li, h1-h6, blockquote, td, th — NOT div, span, nav
 */
function scanPage() {
  const textElements = document.querySelectorAll(
    'p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th, label'
  );

  for (const el of textElements) {
    applyRTL(el);
  }
}

/**
 * Watch for new messages (streaming responses)
 */
const observer = new MutationObserver((mutations) => {
  let shouldScan = false;

  for (const mutation of mutations) {
    if (mutation.addedNodes.length > 0 || mutation.type === 'characterData') {
      shouldScan = true;
      break;
    }
  }

  if (shouldScan) {
    requestAnimationFrame(() => scanPage());
  }
});

// Start observing
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true
});

// Initial scan
scanPage();

// Re-scan for streaming responses
setInterval(scanPage, 2000);

console.log('[Claude RTL] v1.1 ready — targeting response text only');
