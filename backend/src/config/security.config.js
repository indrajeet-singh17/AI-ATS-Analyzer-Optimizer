const AppError = require('../errors/AppError');

function securityConfig(env) {
  const origins = new Set([env.FRONTEND_URL, ...env.ADDITIONAL_ORIGINS]);
  if (env.NODE_ENV === 'development') {
    origins.add('http://localhost:5173');
    origins.add('http://localhost:3000');
  }
  return {
    helmet: { strictTransportSecurity: env.NODE_ENV === 'production' },
    cors: {
      origin(origin, done) {
        if (origin === undefined) return done(null, false);
        if (!origins.has(origin)) return done(new AppError('ORIGIN_DENIED'));
        done(null, true);
      },
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type', 'Accept'],
      exposedHeaders: ['X-Request-Id', 'Retry-After'],
      credentials: false
    }
  };
}

module.exports = securityConfig;
