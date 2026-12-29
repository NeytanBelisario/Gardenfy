// Runs local photos through the same prompt and validation used by analyze-health.
// Usage: npx tsx --env-file=.env.health.local scripts/health-compare.ts <folder> [model]
// Name each file after the known problem, e.g. "falta-de-agua-1.jpg". One Gemini call per photo.
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { DEFAULT_BASIC_MODEL, HealthError, parseHealthRequest, requestHealth } from '../supabase/functions/analyze-health/core';
import { parseIdentificationRequest } from '../supabase/functions/identify-plant/core';

const MAX_PHOTOS = 10;

async function main() {
  const [folder, model = DEFAULT_BASIC_MODEL] = process.argv.slice(2);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!folder || !apiKey) throw new Error('Informe a pasta das fotos e GEMINI_API_KEY em .env.health.local.');
  const files = readdirSync(folder).filter((file) => /\.(jpe?g|png)$/i.test(file)).sort();
  if (!files.length || files.length > MAX_PHOTOS) throw new Error(`Use de 1 a ${MAX_PHOTOS} fotos JPG ou PNG. Encontradas: ${files.length}.`);
  for (const file of files) {
    const started = Date.now();
    try {
      const input = parseHealthRequest({
        requestId: randomUUID(), kind: 'basic',
        photos: [{ base64: readFileSync(join(folder, file)).toString('base64'), mimeType: /png$/i.test(file) ? 'image/png' : 'image/jpeg' }],
      }, parseIdentificationRequest);
      const result = await requestHealth(input, apiKey, model, AbortSignal.timeout(50_000));
      console.log(`\n${file} · ${Date.now() - started} ms · ${result.condition}\n  ${result.summary}`);
      for (const issue of result.issues) console.log(`  - [${issue.likelihood}] ${issue.title}: ${issue.evidence}\n    ${issue.actions.join(' | ')}`);
    } catch (error) {
      console.log(`\n${file} · erro: ${error instanceof HealthError ? error.code : 'inesperado'}`);
      if (error instanceof HealthError && ['rate-limit', 'configuration'].includes(error.code)) break;
    }
  }
}

main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
