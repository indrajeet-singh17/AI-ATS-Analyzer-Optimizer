const { z } = require('zod');

const number = (min, max, fallback) => z.string().regex(/^\d+$/)
  .transform(Number).pipe(z.number().int().min(min).max(max)).default(String(fallback));

const origin = z.string().trim().refine(value => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol)
      && (value === url.origin || value === url.origin + '/');
  } catch { return false; }
}).transform(value => value.replace(/\/$/, ''));

const schema = z.object({
  NODE_ENV: z.enum(['production', 'development', 'test']).default('development'),
  PORT: number(1, 65535, 5000),
  FRONTEND_URL: origin.optional(),
  ADDITIONAL_ORIGINS: z.string().default('').transform(v => v ? v.split(',') : []).pipe(z.array(origin)),
  OPENROUTER_API_KEY: z.string().trim().default(''),
  OPENROUTER_BASE_URL: z.string().url().refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash;
  }).default('https://openrouter.ai/api/v1'),
  TRUST_PROXY_HOPS: number(0, 10, 0),
  API_WINDOW_MS: number(1, 86400000, 60000),
  API_MAX_REQUESTS: number(1, 1000000, 100),
  ANALYSIS_WINDOW_MS: number(1, 86400000, 60000),
  ANALYSIS_MAX_REQUESTS: number(1, 1000000, 10),
  ANALYSIS_MAX_CONCURRENT: number(1, 1000, 4)
}).superRefine((env, ctx) => {
  if (env.NODE_ENV !== 'production') return;
  for (const field of ['FRONTEND_URL', 'OPENROUTER_API_KEY']) {
    if (!env[field] || ['dummy_key', 'your_openrouter_api_key_here'].includes(env[field])) {
      ctx.addIssue({ code: 'custom', path: [field], message: 'Required in production' });
    }
  }
});

function parseEnvironment(input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'));
    throw new Error('Missing or invalid configuration: ' + [...new Set(fields)].join(', '));
  }
  return { FRONTEND_URL: 'http://localhost:5173', ...result.data };
}

module.exports = { parseEnvironment };
