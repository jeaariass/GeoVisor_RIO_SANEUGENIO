// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/RIO_SAN_EUGENIO/',
  server: {
    proxy: {
      // GeoServer (sin cambios)
      '/geoserver': {
        target: 'http://200.7.107.14:8080',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/geoserver/, '/geoserver'),
      },
      // PostgREST en tu VPS
      '/ejecucion': {
        target: 'http://200.7.107.14:3000',
        changeOrigin: true,
        // no hace falta tocar la ruta, ya viene con /ejecucion
        rewrite: path => path,
      },
      '/produccion': {
        target: 'http://200.7.107.14:3000',
        changeOrigin: true,
        rewrite: path => path,
      },
    },
  },
});
