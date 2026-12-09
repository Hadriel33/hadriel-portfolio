/// <reference types="vite/client" />
// Liste des images source déposées dans public/sources (plugin de vite.config.ts), utilisée par src/posters.ts.
declare module 'virtual:poster-sources' {
  const files: string[]
  export default files
}
