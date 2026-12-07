// A YouTube video that doesn't contact YouTube until the visitor presses Play
// or has accepted cookies. Place it inside a .video-wrap.
import { hasConsent, onConsent } from '../lib/consent.js'

function createPlayer(id, title, autoplay) {
  const frame = document.createElement('iframe')
  frame.src = `https://www.youtube-nocookie.com/embed/${id}${autoplay ? '?autoplay=1' : ''}`
  frame.title = title
  frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
  frame.allowFullscreen = true
  frame.loading = 'lazy'
  frame.setAttribute('frameborder', '0')
  return frame
}

function load(button, autoplay) {
  button.replaceWith(createPlayer(button.dataset.videoId, button.dataset.videoTitle, autoplay))
}

export function YouTubeEmbed({ id, title }) {
  if (hasConsent()) return createPlayer(id, title).outerHTML

  return `
    <button type="button" class="video-consent" data-video-id="${id}" data-video-title="${title}">
      <span class="video-consent__play">&#9654; Play video</span>
      <span class="video-consent__title">${title}</span>
      <span class="video-consent__note">Loads from YouTube, which may set cookies and collect data.</span>
    </button>
  `
}

document.addEventListener('click', e => {
  const button = e.target.closest('.video-consent')
  if (button) load(button, true)
})

onConsent(() => {
  document.querySelectorAll('.video-consent').forEach(button => load(button, false))
})
