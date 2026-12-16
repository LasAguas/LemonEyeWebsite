// Writes each page's content into its HTML at build time, so crawlers that
// don't run JavaScript can read it. The page scripts stay the only source of
// the text: each one is run here against a stand-in `document`, and whatever
// it puts into #app is copied into the built HTML. In the browser the same
// script then renders over it as before.
//
// The store page is left out because its products are fetched live.

import { runnerImport } from 'vite'
import { resolve } from 'path'

const PAGES = {
  'index.html': 'src/main.js',
  'about.html': 'src/about.js',
  'contact.html': 'src/contact.js',
  'gigs.html': 'src/gigs.js',
  'press.html': 'src/press.js',
  'socials.html': 'src/socials.js',
  'out-of-reach.html': 'src/out-of-reach.js',
}

const EMPTY_APP = '<div id="app"></div>'

// Only the text is wanted here, so the scripts' stylesheet imports are dropped.
const skipCss = {
  name: 'prerender-skip-css',
  enforce: 'pre',
  resolveId: id => (id.endsWith('.css') ? '\0no-styles' : null),
  load: id => (id === '\0no-styles' ? '' : null),
}

async function render(root, script) {
  const app = { innerHTML: '' }
  const saved = { document: globalThis.document, window: globalThis.window }

  globalThis.document = {
    cookie: '',
    querySelector: selector => (selector === '#app' ? app : null),
    querySelectorAll: () => [],
    addEventListener: () => {},
  }
  globalThis.window = { addEventListener: () => {} }

  try {
    // A fresh import per page, as in the browser.
    await runnerImport(resolve(root, script), {
      root,
      configFile: false,
      logLevel: 'error',
      plugins: [skipCss],
    })
  } finally {
    Object.assign(globalThis, saved)
  }

  if (!app.innerHTML.trim()) throw new Error(`Pre-render: ${script} put nothing into #app`)

  // Forms only work once their script has run. Until then, keep them from
  // submitting natively, which would put what was typed into the URL.
  return app.innerHTML.replaceAll('<button type="submit"', '<button disabled type="submit"')
}

export function prerender() {
  let root
  let queue = Promise.resolve()

  return {
    name: 'prerender',
    apply: 'build',
    configResolved(config) {
      root = config.root
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const script = PAGES[ctx.path.replace(/^\//, '')]
        if (!script) return html
        if (!html.includes(EMPTY_APP)) throw new Error(`Pre-render: no ${EMPTY_APP} in ${ctx.path}`)

        // One page at a time, because the stand-in `document` is global.
        const content = queue.then(() => render(root, script))
        queue = content.catch(() => {})
        return content.then(body => html.replace(EMPTY_APP, () => `<div id="app">${body}</div>`))
      },
    },
  }
}
