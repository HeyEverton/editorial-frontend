export interface UtmAttribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  gclid?: string;
  fbclid?: string;
  landing_path?: string;
  captured_at?: string;
}

const UTM_STORAGE_KEY = 'runa_utm_attribution';
const UTM_KEYS: Array<keyof UtmAttribution> = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid',
];

let initialized = false;
const firedPurchases = new Set<string>();

// Acesso estático literal a import.meta.env.VITE_* (obrigatório para o Vite injetar os valores no build de produção)
const STATIC_ENV: Record<string, string | undefined> = {
  VITE_META_PIXEL_ID: typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_META_PIXEL_ID : undefined,
  VITE_GA_MEASUREMENT_ID: typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_GA_MEASUREMENT_ID : undefined,
  VITE_GOOGLE_ADS_ID: typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_GOOGLE_ADS_ID : undefined,
  VITE_GOOGLE_ADS_SIGNUP_LABEL:
    typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_GOOGLE_ADS_SIGNUP_LABEL : undefined,
  VITE_GOOGLE_ADS_PURCHASE_LABEL:
    typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_GOOGLE_ADS_PURCHASE_LABEL : undefined,
  VITE_CLARITY_ID: typeof import.meta.env !== 'undefined' ? import.meta.env.VITE_CLARITY_ID : undefined,
};

function getEnv(key: string): string {
  return String(STATIC_ENV[key] || '').trim();
}

export function parseUtmFromSearch(search: string, pathname = '/'): UtmAttribution | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const found: UtmAttribution = {};
  let hasAny = false;

  for (const key of UTM_KEYS) {
    const val = params.get(key)?.trim();
    if (val) {
      found[key] = val.slice(0, 200);
      hasAny = true;
    }
  }

  if (!hasAny) return null;
  found.landing_path = pathname;
  found.captured_at = new Date().toISOString();
  return found;
}

export function captureUtmParams(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  const parsed = parseUtmFromSearch(window.location.search, window.location.pathname);
  if (parsed) {
    try {
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // Storage indisponível (modo privado restrito)
    }
    return parsed;
  }
  return getStoredUtmParams();
}

export function getStoredUtmParams(): UtmAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UtmAttribution) : null;
  } catch {
    return null;
  }
}

function injectScript(id: string, src: string): void {
  if (typeof document === 'undefined' || document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

const SENSITIVE_ROUTE_PREFIXES = [
  '/checkout',
  '/elite',
  '/studio',
  '/aprovar',
  '/briefing',
  '/proposta',
  '/producao',
];

const SENSITIVE_QUERY_KEYS = new Set(['resettoken', 'token', 'access_token', 'apikey', 'key']);

function isSensitiveRoute(pathname: string): boolean {
  const normalized = (pathname || '/').toLowerCase();
  return SENSITIVE_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

function sanitizeAnalyticsPath(rawPath: string): string {
  try {
    const parsed = new URL(rawPath, window.location.origin);
    const cleanPath = parsed.pathname.replace(
      /^(\/(?:aprovar|briefing|proposta|producao)\/)([^/?#]+)/i,
      '$1[redacted]'
    );
    const safeParams = new URLSearchParams();
    parsed.searchParams.forEach((value, key) => {
      if (!SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        safeParams.append(key, value);
      }
    });
    const qs = safeParams.toString();
    return qs ? `${cleanPath}?${qs}` : cleanPath;
  } catch {
    return '/';
  }
}

/**
 * Inicializa Meta Pixel, Google Analytics 4 / Google Ads (gtag) e Microsoft Clarity
 * apenas quando as respectivas variáveis VITE_* estiverem configuradas.
 * Bloqueia Microsoft Clarity em rotas sensíveis (checkout, painel autenticado e portais com token).
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined' || initialized) return;
  const currentPathname = window.location.pathname || '/';
  const onSensitiveRoute = isSensitiveRoute(currentPathname);

  // Nunca carrega scripts de rastreamento/replay na página de checkout ou portais privados com token
  if (onSensitiveRoute) return;

  initialized = true;

  captureUtmParams();

  const metaPixelId = getEnv('VITE_META_PIXEL_ID');
  const gaId = getEnv('VITE_GA_MEASUREMENT_ID');
  const googleAdsId = getEnv('VITE_GOOGLE_ADS_ID');
  const clarityId = getEnv('VITE_CLARITY_ID');
  const win = window as any;

  // 1. Meta Pixel (Facebook / Instagram Ads)
  if (metaPixelId && !win.fbq) {
    const fbq: any = function (...args: any[]) {
      if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, args);
      } else {
        fbq.queue.push(args);
      }
    };
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    win.fbq = fbq;
    win._fbq = fbq;

    injectScript('runa-meta-pixel', 'https://connect.facebook.net/en_US/fbevents.js');
    win.fbq('init', metaPixelId);
  }

  // 2. Google Analytics 4 + Google Ads (gtag.js)
  const primaryGtagId = gaId || googleAdsId;
  if (primaryGtagId) {
    win.dataLayer = win.dataLayer || [];
    if (!win.gtag) {
      win.gtag = function (...args: any[]) {
        win.dataLayer.push(args);
      };
    }
    injectScript('runa-gtag-js', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryGtagId)}`);
    win.gtag('js', new Date());
    if (gaId) {
      win.gtag('config', gaId, { send_page_view: false });
    }
    if (googleAdsId) {
      win.gtag('config', googleAdsId);
    }
  }

  // 3. Microsoft Clarity (mapas de calor e gravações anônimas)
  if (clarityId && !win.clarity) {
    win.clarity = function (...args: any[]) {
      (win.clarity.q = win.clarity.q || []).push(args);
    };
    injectScript('runa-clarity-js', `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`);
    const utm = getStoredUtmParams();
    if (utm?.utm_source) win.clarity('set', 'utm_source', utm.utm_source);
    if (utm?.utm_campaign) win.clarity('set', 'utm_campaign', utm.utm_campaign);
    if (utm?.utm_medium) win.clarity('set', 'utm_medium', utm.utm_medium);
  }
}

export function trackPageView(path: string): void {
  if (typeof window === 'undefined') return;
  captureUtmParams();

  const pathname = path.split('?')[0] || '/';
  if (isSensitiveRoute(pathname)) {
    return;
  }

  const safePath = sanitizeAnalyticsPath(path);
  const safeLocation = `${window.location.origin}${safePath}`;
  const win = window as any;

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'PageView');
  }
  if (typeof win.gtag === 'function') {
    const gaId = getEnv('VITE_GA_MEASUREMENT_ID');
    if (gaId) {
      win.gtag('event', 'page_view', {
        page_path: safePath,
        page_location: safeLocation,
        page_title: document.title,
      });
    }
  }
}

export function trackViewContent(contentName: string, metadata: Record<string, any> = {}): void {
  if (typeof window === 'undefined') return;
  const win = window as any;
  const utm = getStoredUtmParams();

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'ViewContent', { content_name: contentName, ...metadata });
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'view_item', {
      item_name: contentName,
      ...metadata,
      ...(utm ? { campaign_source: utm.utm_source, campaign_name: utm.utm_campaign } : {}),
    });
  }
}

export function trackCompleteRegistration(method = 'email'): void {
  if (typeof window === 'undefined') return;
  const win = window as any;
  const googleAdsId = getEnv('VITE_GOOGLE_ADS_ID');
  const signupLabel = getEnv('VITE_GOOGLE_ADS_SIGNUP_LABEL');

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'CompleteRegistration', { status: true, content_name: 'Teste Grátis Runa', method });
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'sign_up', { method });
    if (googleAdsId && signupLabel) {
      win.gtag('event', 'conversion', { send_to: `${googleAdsId}/${signupLabel}` });
    }
  }
  if (typeof win.clarity === 'function') {
    win.clarity('event', 'signup');
  }
}

export function trackStartTrial(mode = 'generative'): void {
  if (typeof window === 'undefined') return;
  const win = window as any;

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'StartTrial', { content_name: 'Primeiro Dossiê Runa', mode });
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'generate_lead', { event_category: 'activation', mode });
  }
  if (typeof win.clarity === 'function') {
    win.clarity('event', 'start_trial');
  }
}

export function trackInitiateCheckout(params: {
  planId: string;
  planName: string;
  cycle: 'mensal' | 'anual';
  value: number;
}): void {
  if (typeof window === 'undefined') return;
  const win = window as any;

  if (typeof win.fbq === 'function') {
    win.fbq('track', 'InitiateCheckout', {
      currency: 'BRL',
      value: params.value,
      content_name: `${params.planName} (${params.cycle})`,
      content_ids: [params.planId],
      content_type: 'product',
    });
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'begin_checkout', {
      currency: 'BRL',
      value: params.value,
      items: [{ item_id: params.planId, item_name: `${params.planName} (${params.cycle})`, price: params.value, quantity: 1 }],
    });
  }
  if (typeof win.clarity === 'function') {
    win.clarity('set', 'checkout_plan', `${params.planId}_${params.cycle}`);
    win.clarity('event', 'initiate_checkout');
  }
}

export function trackPurchase(params: {
  transactionId?: string;
  planId: string;
  planName: string;
  cycle: 'mensal' | 'anual';
  value: number;
}): boolean {
  if (typeof window === 'undefined') return false;
  const dedupKey = params.transactionId || `${params.planId}-${params.cycle}-${params.value}`;
  if (firedPurchases.has(dedupKey)) return false;
  firedPurchases.add(dedupKey);

  const win = window as any;
  const googleAdsId = getEnv('VITE_GOOGLE_ADS_ID');
  const purchaseLabel = getEnv('VITE_GOOGLE_ADS_PURCHASE_LABEL');

  if (typeof win.fbq === 'function') {
    win.fbq(
      'track',
      'Purchase',
      {
        currency: 'BRL',
        value: params.value,
        content_name: `${params.planName} (${params.cycle})`,
        content_ids: [params.planId],
        content_type: 'product',
      },
      params.transactionId ? { eventID: params.transactionId } : undefined
    );
  }
  if (typeof win.gtag === 'function') {
    win.gtag('event', 'purchase', {
      transaction_id: dedupKey,
      currency: 'BRL',
      value: params.value,
      items: [{ item_id: params.planId, item_name: `${params.planName} (${params.cycle})`, price: params.value, quantity: 1 }],
    });
    if (googleAdsId && purchaseLabel) {
      win.gtag('event', 'conversion', {
        send_to: `${googleAdsId}/${purchaseLabel}`,
        value: params.value,
        currency: 'BRL',
        transaction_id: dedupKey,
      });
    }
  }
  if (typeof win.clarity === 'function') {
    win.clarity('set', 'purchased_plan', `${params.planId}_${params.cycle}`);
    win.clarity('event', 'purchase');
  }
  return true;
}

export function parseBrazilianPrice(raw: string | number): number {
  if (typeof raw === 'number') return raw;
  const normalized = String(raw || '0').replace(/\./g, '').replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}
