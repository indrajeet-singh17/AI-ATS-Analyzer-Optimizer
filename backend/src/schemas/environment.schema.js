const { z } = require('zod');
const { MODEL_PRIORITY_LIST } = require('../config/aiModels.config');
const { DEFAULTS } = require('../config/aiRuntime.config');

const number = (min, max, fallback) => z.string().regex(/^\d+$/)
  .transform(Number).pipe(z.number().int().min(min).max(max)).prefault(String(fallback));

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
  AI_COACHING_ENABLED: z.enum(['true', 'false']).default('true').transform(value => value === 'true'),
  OPENROUTER_BASE_URL: z.string().url().refine(value => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search && !url.hash;
  }).default('https://openrouter.ai/api/v1'),
  OPENROUTER_MODELS: z.string().default(MODEL_PRIORITY_LIST.join(','))
    .transform(value => value.split(',').map(model => model.trim()))
    .pipe(z.array(z.enum(MODEL_PRIORITY_LIST)).min(1).max(3).refine(models => new Set(models).size === models.length)),
  ANALYSIS_DEADLINE_MS: number(1, 60000, DEFAULTS.ANALYSIS_DEADLINE_MS),
  AI_TOTAL_TIMEOUT_MS: number(1, 45000, DEFAULTS.AI_TOTAL_TIMEOUT_MS),
  AI_MODEL_TIMEOUT_MS: number(1, 15000, DEFAULTS.AI_MODEL_TIMEOUT_MS),
  AI_MAX_RETRIES_PER_MODEL: number(0, 1, DEFAULTS.AI_MAX_RETRIES_PER_MODEL),
  AI_RETRY_DELAY_MS: number(0, 5000, DEFAULTS.AI_RETRY_DELAY_MS),
  REQUEST_RECEIVE_TIMEOUT_MS: number(1000, 30000, 25000),
  SHUTDOWN_GRACE_MS: number(1000, 90000, 65000),
  TRUST_PROXY_HOPS: number(0, 10, 0),
  API_WINDOW_MS: number(1, 86400000, 60000),
  API_MAX_REQUESTS: number(1, 1000000, 100),
  ANALYSIS_WINDOW_MS: number(1, 86400000, 60000),
  ANALYSIS_MAX_REQUESTS: number(1, 1000000, 10),
  ANALYSIS_MAX_CONCURRENT: number(1, 1000, 4)
}).superRefine((env, ctx) => {
  if (env.AI_TOTAL_TIMEOUT_MS > env.ANALYSIS_DEADLINE_MS) {
    ctx.addIssue({ code: 'custom', path: ['AI_TOTAL_TIMEOUT_MS'], message: 'Must fit the analysis deadline' });
  }
  if (env.AI_MODEL_TIMEOUT_MS > env.AI_TOTAL_TIMEOUT_MS) {
    ctx.addIssue({ code: 'custom', path: ['AI_MODEL_TIMEOUT_MS'], message: 'Must fit the AI deadline' });
  }
  if (env.NODE_ENV !== 'production') return;
  const required = ['FRONTEND_URL'];
  if (env.AI_COACHING_ENABLED) required.push('OPENROUTER_API_KEY');
  for (const field of required) {
    if (!env[field] || ['dummy_key', 'your_openrouter_api_key_here'].includes(env[field])) {
      ctx.addIssue({ code: 'custom', path: [field], message: 'Required in production' });
    }
  }
  if (env.FRONTEND_URL && !env.FRONTEND_URL.startsWith('https://')) {
    ctx.addIssue({ code: 'custom', path: ['FRONTEND_URL'], message: 'HTTPS is required in production' });
  }
  if (env.ADDITIONAL_ORIGINS.some(value => !value.startsWith('https://'))) {
    ctx.addIssue({ code: 'custom', path: ['ADDITIONAL_ORIGINS'], message: 'HTTPS is required in production' });
  }
});

function parseEnvironment(input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = result.error.issues.map(issue => issue.path.join('.'));
    const unique = [...new Set(fields)];
    throw Object.assign(new Error('Missing or invalid configuration: ' + unique.join(', ')), {
      code: 'INVALID_CONFIGURATION', fields: unique
    });
  }
  return { FRONTEND_URL: 'http://localhost:5173', ...result.data };
}

module.exports = { parseEnvironment };
