/**
 * Normaliza VITE_API_URL para evitar falhas comuns em produção:
 * - Remove barras finais sobrando
 * - Adiciona https:// se o domínio foi configurado sem protocolo (ex: api.useruna.com/api)
 * - Garante o sufixo /api se o usuário configurou apenas o host do backend
 */
export function normalizeApiBaseUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return 'http://localhost:3001/api';
  }

  let url = trimmed;

  // Caminho relativo explícito (ex: /api via proxy reverso)
  if (url.startsWith('/')) {
    return url;
  }

  // Se faltou o protocolo (ex: editorial-backend.up.railway.app/api), adiciona automaticamente
  if (!/^https?:\/\//i.test(url)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
    url = `${isLocal ? 'http://' : 'https://'}${url}`;
  }

  // Se apontou apenas para a raiz do backend sem /api, acrescenta /api
  try {
    const parsed = new URL(url);
    if (!parsed.pathname || parsed.pathname === '/') {
      url = `${url}/api`;
    }
  } catch {
    // Mantém valor como está se URL não puder ser parseada
  }

  return url.replace(/\/+$/, '');
}

export function isUnexpectedHtmlResponse(data: unknown): boolean {
  if (typeof data !== 'string') return false;
  const sample = data.trim().slice(0, 200).toLowerCase();
  return sample.startsWith('<!doctype html') || sample.startsWith('<html');
}
