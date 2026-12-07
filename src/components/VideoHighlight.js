import { YouTubeEmbed } from './YouTubeEmbed.js'

export function VideoHighlight() {
  return `
    <div class="col--video">
      <h2 class="heading" style="text-align:center;">She Knows Music Video</h2>
      <div class="video-wrap">
        ${YouTubeEmbed({ id: 'nCPb7jzWGrU', title: 'Lemon Eye - SHE KNOWS (Official Music Video)' })}
      </div>
    </div>
  `
}
