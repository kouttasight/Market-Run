import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

// Check exactly the tracked source; report filenames, never matched credentials.
const files = execFileSync('git', ['ls-files', '-z'], {encoding: 'utf8'}).split('\0').filter(Boolean);
if (!files.length) throw new Error('No tracked source files to inspect');
const prohibited = /(^|\/)(?:node_modules|\.netlify|\.wrangler|private-data|backups)(\/|$)|(^|\/)(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?)$/;
const signatures = [
  /\bnr_[a-f0-9]{64}\b/i,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:VAPID_PRIVATE_KEY|NIGERIAN_RADIO_API_KEY|CLOUDFLARE_API_TOKEN|NETLIFY_AUTH_TOKEN)\s*[=:]\s*["']?[A-Za-z0-9_+/=-]{20,}/,
];
const failures=[];
for (const file of files) {
  if (prohibited.test(file) && !['.env.example','.dev.vars.example'].includes(file)) failures.push(file);
  if (/\.(?:png|webp|jpg|jpeg|woff2?|mp[34])$/i.test(file)) continue;
  const source=readFileSync(file,'utf8');
  if (signatures.some(pattern=>pattern.test(source))) failures.push(file);
}
if(failures.length) {
  console.error('Review these files before upload (values withheld):\n'+[...new Set(failures)].join('\n'));
  process.exitCode=1;
} else console.log(`Checked ${files.length} tracked files: no prohibited local data or recognized credential patterns found.`);
