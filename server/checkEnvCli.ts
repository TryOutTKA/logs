import { evaluateEnvReadiness, formatReadinessLogLines } from './envReadiness.ts';

const forceProd = process.argv.includes('--prod');
const report = evaluateEnvReadiness(process.env, {
  isProd: forceProd || process.env.NODE_ENV === 'production',
  includeKeyDetails: true,
});

for (const line of formatReadinessLogLines(report)) {
  console.log(line);
}

console.log('\nDetail per key (status saja, tanpa nilai secret):');
for (const k of report.keys || []) {
  const tag = k.status.toUpperCase().padEnd(7);
  console.log(`  [${tag}] ${k.key.padEnd(22)} (${k.requirement}) — ${k.message_id}`);
}

if (forceProd && !report.ready_for_production) {
  console.error('\n[env-readiness] BELUM SIAP PRODUKSI. Lengkapi key di atas sesuai doku.key.md.');
  process.exit(1);
}
