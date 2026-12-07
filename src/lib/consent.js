// The visitor's cookie choice. public/assets/js/tracker.js owns the banner,
// sets the cookie and fires `le:consent` when Accept is clicked.
export function hasConsent() {
  return /(?:^|;\s*)le_consent=true(?:;|$)/.test(document.cookie)
}

// Runs fn now if consent was already given, otherwise if and when it is.
export function onConsent(fn) {
  if (hasConsent()) fn()
  else window.addEventListener('le:consent', fn, { once: true })
}
