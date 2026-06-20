// ====================================================
// DATA ADAPTER SWITCH
// Picks the storage backend based on DATA_MODE in .env
//   json     -> api/database/jsonAdapter.js   (zero setup, default)
//   database -> api/database/dbAdapter.js     (MySQL)
//   sheets   -> api/database/sheetsAdapter.js (Google Sheets for products)
// Every route in the app imports from here, so switching modes
// never requires touching route code.
// ====================================================
const mode = (process.env.DATA_MODE || 'json').toLowerCase();

let adapter;
if (mode === 'database') {
  adapter = require('./dbAdapter');
} else if (mode === 'sheets') {
  adapter = require('./sheetsAdapter');
} else {
  adapter = require('./jsonAdapter');
}

console.log(`[Prime Layer Store] Data mode: ${mode}`);

module.exports = adapter;
