import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { copyFile, unlink } from 'node:fs/promises';

export default defineConfig({
  plugins: [{
    name: 'server-rendered-board-routes',
    async closeBundle() {
      await copyFile('dist/car-care/index.html', 'dist/board-shell.html');
      // Vercel serves existing static files before list rewrites.
      for (const path of ['car-care/index.html', 'repair-cases/index.html', 'news/index.html', 'faq/index.html', 'care-guide/index.html', 'cases/index.html', 'sitemap.xml']) {
        await unlink(`dist/${path}`).catch(error => { if (error.code !== 'ENOENT') throw error; });
      }
    },
  }],
  build: {
    rollupOptions: {
      input: {
        antifreezeCoolant: resolve(import.meta.dirname, 'blog/antifreeze-coolant-guide/index.html'),
        snowDayCare: resolve(import.meta.dirname, 'blog/snow-day-car-care/index.html'),
        engineOilLevel: resolve(import.meta.dirname, 'blog/engine-oil-level-dipstick/index.html'),
        engineOilTypes: resolve(import.meta.dirname, 'blog/engine-oil-types-viscosity/index.html'),
        evReducer: resolve(import.meta.dirname, 'blog/ev-reducer/index.html'),
        instrumentCluster: resolve(import.meta.dirname, 'blog/instrument-cluster-replacement/index.html'),
        dieselEmissions: resolve(import.meta.dirname, 'blog/diesel-emissions/index.html'),
        hybrid12vBattery: resolve(import.meta.dirname, 'blog/hybrid-12v-battery/index.html'),
        winterCarCheck: resolve(import.meta.dirname, 'blog/winter-car-check/index.html'),
        boardCare: resolve(import.meta.dirname, 'car-care/index.html'),
        boardRepairs: resolve(import.meta.dirname, 'repair-cases/index.html'),
        boardNews: resolve(import.meta.dirname, 'news/index.html'),
        boardFaq: resolve(import.meta.dirname, 'faq/index.html'),
        boardAdmin: resolve(import.meta.dirname, 'admin/index.html'),
        wheelAlignment: resolve(import.meta.dirname, 'blog/wheel-alignment/index.html'),
        lpgFuelFilter: resolve(import.meta.dirname, 'blog/lpg-fuel-filter/index.html'),
        blog: resolve(import.meta.dirname, 'blog/index.html'),
        transmissionExchange: resolve(import.meta.dirname, './blog/transmission-oil-exchange/index.html'),
        winterCoolant: resolve(import.meta.dirname, './blog/winter-coolant/index.html'),
        brakePadDisc: resolve(import.meta.dirname, './blog/brake-pad-disc-replacement/index.html'),
        tireReplacement: resolve(import.meta.dirname, 'blog/tire-replacement/index.html'),
        tireWinterPressure: resolve(import.meta.dirname, 'blog/tire-winter-pressure/index.html'),
        tireCracks: resolve(import.meta.dirname, 'blog/tire-cracks/index.html'),
        airconCheck: resolve(import.meta.dirname, 'blog/aircon-check/index.html'),
        batteryCheck: resolve(import.meta.dirname, 'blog/battery-check/index.html'),
        oilInterval: resolve(import.meta.dirname, 'blog/engine-oil-change-interval/index.html'),
        oilCheck: resolve(import.meta.dirname, 'blog/engine-oil-basic-check/index.html'),
        blogDetail: resolve(import.meta.dirname, 'blog/summer-check/index.html'),
        home: resolve(import.meta.dirname, 'index.html'),
        about: resolve(import.meta.dirname, 'about/index.html'),
        services: resolve(import.meta.dirname, 'services/index.html'),
        cases: resolve(import.meta.dirname, 'cases/index.html'),
        caseDetail: resolve(import.meta.dirname, 'cases/detail/index.html'),
        guide: resolve(import.meta.dirname, 'care-guide/index.html'),
        guideDetail: resolve(import.meta.dirname, 'care-guide/detail/index.html'),
        reviews: resolve(import.meta.dirname, 'reviews-faq/index.html'),
        contact: resolve(import.meta.dirname, 'contact/index.html'),
      },
    },
  },
});
