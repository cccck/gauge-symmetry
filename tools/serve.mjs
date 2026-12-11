// Local preview: node tools/serve.mjs [port]  → http://127.0.0.1:<port>/
import { startServer } from './lib/server.mjs';
const port = +(process.argv[2] || 8000);
const { url } = await startServer(port);
console.log(`Serving site/ at ${url}  (Ctrl+C to stop)`);
