import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const rawApiUrl = process.env.API_URL;

if (!rawApiUrl || !rawApiUrl.trim()) {
  console.log('[set-env] API_URL not set; keeping existing environment.prod.ts.');
  process.exit(0);
}

let normalized = rawApiUrl.trim().replace(/\/+$/, '');
if (!normalized.endsWith('/api')) {
  normalized = `${normalized}/api`;
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const targetPath = resolve(__dirname, '../src/environments/environment.prod.ts');

const content = `export const environment = {
  production: true,
  apiUrl: ${JSON.stringify(normalized)}
};
`;

writeFileSync(targetPath, content, 'utf8');
console.log(`[set-env] Configured production apiUrl -> ${normalized}`);
