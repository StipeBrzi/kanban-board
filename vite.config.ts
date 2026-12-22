import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The built page blocks its own network access, so "offline and local only"
// is enforced by the browser. Dev mode is exempt because hot reload needs it.
const blockNetwork: Plugin = {
  name: 'block-network',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
}

// The redirect in index.html is only for the source file, not the built page.
const stripSourceOnly: Plugin = {
  name: 'strip-source-only',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/\s*<!-- source-only -->[\s\S]*?<!-- \/source-only -->/, ''),
  },
}

// Everything is inlined into dist/index.html so it opens with a double-click.
export default defineConfig({
  plugins: [stripSourceOnly, react(), viteSingleFile(), blockNetwork],
})
