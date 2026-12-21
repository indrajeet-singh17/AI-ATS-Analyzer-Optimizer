export function validatePublicEnvironment(values, { hosted = false } = {}) {
  const unknown = Object.keys(values).filter(key => key.startsWith('VITE_') && key !== 'VITE_API_URL');
  if (unknown.length) throw new Error('Unsupported public frontend environment variables: ' + unknown.join(', '));

  const configured = (values.VITE_API_URL || '').trim();
  if (!configured) {
    if (hosted) throw new Error('VITE_API_URL must be configured for the hosted frontend build');
    return '';
  }
  let url;
  try { url = new URL(configured); } catch { throw new Error('VITE_API_URL must be an absolute API origin'); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.pathname !== '/' || /[?#]/.test(configured) ||
      !(url.protocol === 'https:' || (!hosted && loopback && url.protocol === 'http:'))) {
    throw new Error('VITE_API_URL must be an HTTPS origin without credentials, path, query or fragment (HTTP loopback is allowed locally)');
  }
  return url.origin;
}
