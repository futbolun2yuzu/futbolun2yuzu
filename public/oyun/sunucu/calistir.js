// GitHub Actions: node public/oyun/sunucu/calistir.js
'use strict';
const DbRest = require('./db-rest.js');
const { zamanla } = require('./zamanlayici.js');
const url = process.env.SUPABASE_URL, anahtar = process.env.SUPABASE_SECRET;
if (!url || !anahtar) { console.error('SUPABASE_URL ve SUPABASE_SECRET tanımlı olmalı (GitHub → Settings → Secrets).'); process.exit(1); }
zamanla(DbRest(url, anahtar), Date.now()).then(r => { console.log('Sonuç:', JSON.stringify(r)); }).catch(e => { console.error(e); process.exit(1); });
