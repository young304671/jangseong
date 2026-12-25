// This file is served by the local preview script only, never imported by the site.
import '../style.css';
import '../board.css';
import '../closures.css';
import { initClosureAdmin } from '../closures-admin.js';
const localClient = {
  from(table) {
    if (table !== 'closures') throw new Error('Preview only supports closures');
    let method = 'GET', values, id;
    async function execute() {
      const response = await fetch('/__preview/closures' + (id ? `?id=${encodeURIComponent(id)}` : ''), {
        method, headers: { 'Content-Type': 'application/json' }, ...(method !== 'GET' ? { body: JSON.stringify(values || {}) } : {}),
      });
      const data = await response.json();
      return response.ok ? { data, error: null } : { data: null, error: data };
    }
    const query = {
      select() { return query; }, order() { return query; }, eq(key, value) { if (key !== 'id') throw new Error(); id = value; return query; },
      insert(value) { method = 'POST'; values = value; return query; },
      update(value) { method = 'PATCH'; values = value; return query; },
      delete() { method = 'DELETE'; return query; }, then(resolve, reject) { return execute().then(resolve, reject); },
    };
    return query;
  },
};
initClosureAdmin(document.getElementById('closure-preview-root'), localClient);
