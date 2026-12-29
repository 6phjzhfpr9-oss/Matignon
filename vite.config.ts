import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
// L'attribut « crossorigin » bloquerait la feuille de style dans un cadre isolé.
const sansCroisement = { name: 'sans-crossorigin', enforce: 'post' as const, transformIndexHtml: (h: string) => h.replace(/ crossorigin/g, '') }
// base relative : le même dossier marche sur GitHub Pages, dans un artefact et en local.
export default defineConfig({ base: './', plugins: [preact(), sansCroisement], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, rolldownOptions: { output: { entryFileNames: 'assets/jeu.js', assetFileNames: 'assets/[name][extname]' } } } })
