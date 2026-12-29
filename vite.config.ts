import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'
// base relative : le même dossier marche sur GitHub Pages, dans un artefact et en local.
export default defineConfig({ base: './', plugins: [preact()], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 } })
