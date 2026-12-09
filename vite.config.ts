import { defineConfig, type Plugin } from 'vite'
import { resolve } from 'node:path'
import { existsSync, readdirSync } from 'node:fs'

// Affiches en glyphes (src/posters.ts) : la liste des images déposées dans public/sources est lue ici, au build
// et au lancement du serveur de dev. Le site sait ainsi quelles sources existent sans requête qui échoue.
function posterSources(): Plugin {
  const id = 'virtual:poster-sources', rid = '\0' + id
  const dir = resolve(__dirname, 'public/sources')
  const list = () => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : [])
  return {
    name: 'poster-sources',
    resolveId: (i) => (i === id ? rid : undefined),
    load: (i) => (i === rid ? `export default ${JSON.stringify(list())}` : undefined),
    configureServer(server) {
      server.watcher.add(dir)
      const reload = (f: string) => {
        if (!f.startsWith(dir)) return
        const m = server.moduleGraph.getModuleById(rid)
        if (m) server.moduleGraph.invalidateModule(m)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('unlink', reload)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [posterSources()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 800,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), cv: resolve(__dirname, 'cv.html') } },
  },
})
