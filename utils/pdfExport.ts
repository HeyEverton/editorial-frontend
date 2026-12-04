import { EditorialDocument } from '../types';

export type PdfExportFormat = 'a3' | 'mobile';

/**
 * Coleta todas as regras CSS já carregadas na página (Tailwind compilado, theme.css,
 * fontes acessíveis e tags <style> inline) para injetar diretamente no clone do html2canvas.
 * Isso impede que falhas de CORS/rede em <link rel="stylesheet" crossorigin> no iframe
 * clonado deixem o PDF sem estilos em produção.
 */
function collectInlinedStyles(): { cssText: string; inlinedHrefs: Set<string> } {
  const chunks: string[] = [];
  const inlinedHrefs = new Set<string>();

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules || rules.length === 0) continue;
      let sheetCss = '';
      for (const rule of Array.from(rules)) {
        sheetCss += `${rule.cssText}\n`;
      }
      if (sheetCss.trim()) {
        chunks.push(sheetCss);
        if (sheet.href) {
          inlinedHrefs.add(sheet.href);
        }
      }
    } catch {
      // Folha cross-origin sem CORS; mantém o <link> original no clone
    }
  }

  return { cssText: chunks.join('\n'), inlinedHrefs };
}

interface PreRenderedSvg {
  pngDataUrl: string;
  w: number;
  h: number;
}

/**
 * Pré-rasteriza um SVG inline (ex: RunaLogo) em PNG 3x base64 com sua cor computada explícita.
 * O html2canvas renderiza <img> PNG base64 com 100% de confiabilidade (ao contrário de SVG inline).
 */
function prerenderSvgToPng(svg: SVGSVGElement): Promise<PreRenderedSvg | null> {
  return new Promise((resolve) => {
    try {
      const computed = window.getComputedStyle(svg);
      const attrFill = svg.getAttribute('fill');
      const resolvedColor =
        (attrFill && attrFill !== 'currentColor' ? attrFill : null) ||
        computed.color ||
        '#1A1817';

      const rect = svg.getBoundingClientRect();
      const vb = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
      const vbRatio = vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0 ? vb[2] / vb[3] : 1.76;
      const h = Math.max(24, Math.round(rect.height || 48));
      const w = Math.max(24, Math.round(rect.width > 4 ? rect.width : h * vbRatio));

      const svgCopy = svg.cloneNode(true) as SVGSVGElement;
      svgCopy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svgCopy.setAttribute('width', String(w * 3));
      svgCopy.setAttribute('height', String(h * 3));
      svgCopy.setAttribute('fill', resolvedColor);
      svgCopy.removeAttribute('class');
      svgCopy.removeAttribute('style');
      svgCopy.querySelectorAll('path, circle, rect, polygon, line').forEach((node) => {
        const f = node.getAttribute('fill');
        if (!f || f === 'currentColor') {
          node.setAttribute('fill', resolvedColor);
        }
      });

      const xml = new XMLSerializer().serializeToString(svgCopy);
      const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = w * 3;
          canvas.height = h * 3;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const pngDataUrl = canvas.toDataURL('image/png');
          resolve({ pngDataUrl, w, h });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = svgDataUrl;
    } catch {
      resolve(null);
    }
  });
}

/**
 * Exporta o elemento #editorial-doc para PDF A3 (297mm) ou Mobile (118mm)
 * preservando 100% do layout Tailwind, fontes, cores, marca d'água e logo SVG do RUNA.
 */
export async function exportEditorialToPdf(params: {
  element: HTMLElement;
  doc: EditorialDocument;
  format: PdfExportFormat;
  backgroundColor?: string;
}): Promise<void> {
  const html2pdf = (window as any).html2pdf;
  if (!html2pdf) {
    throw new Error('Biblioteca de geração de PDF não carregada. Recarregue a página e tente novamente.');
  }

  const { element, doc, format, backgroundColor } = params;
  const isMobile = format === 'mobile';
  const targetPxWidth = isMobile ? 446 : 1123; // 118mm / 297mm em 96dpi
  const pagePxHeight = isMobile ? 794 : 1587; // 210mm / 420mm em 96dpi
  const jsPdfFormat: any = isMobile ? [118, 210] : 'a3';
  const safeFilename = `${(doc.title || 'planejamento')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'planejamento'}-${format}-runa.pdf`;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const { cssText, inlinedHrefs } = collectInlinedStyles();

  // Pré-rasteriza todos os SVGs (RunaLogo) para PNG 3x e substitui no DOM ANTES do clone do html2canvas
  // (html2canvas pré-carrega imagens do DOM original; <img> criadas apenas dentro do onclone ficam fora do cache)
  const liveSvgs = Array.from(element.querySelectorAll('svg'));
  const preRenderedSvgs = await Promise.all(liveSvgs.map((svg) => prerenderSvgToPng(svg)));
  const swappedSvgs: Array<{ svg: SVGSVGElement; img: HTMLImageElement }> = [];

  for (let i = 0; i < liveSvgs.length; i++) {
    const svg = liveSvgs[i];
    const info = preRenderedSvgs[i];
    if (!info || !svg.parentNode) continue;

    const img = document.createElement('img');
    img.src = info.pngDataUrl;
    img.width = info.w;
    img.height = info.h;
    img.alt = 'Runa';
    img.style.width = `${info.w}px`;
    img.style.height = `${info.h}px`;
    img.style.display = 'block';
    img.style.flexShrink = '0';
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => {});
    }
    svg.parentNode.replaceChild(img, svg);
    swappedSvgs.push({ svg, img });
  }

  // Estende a altura mínima do documento para múltiplo exato de páginas (elimina faixa branca no rodapé da última página)
  const prevMinHeight = element.style.minHeight;
  const naturalHeight = element.scrollHeight || element.offsetHeight;
  if (naturalHeight > 0) {
    const totalPages = Math.max(1, Math.ceil(naturalHeight / pagePxHeight));
    element.style.minHeight = `${totalPages * pagePxHeight}px`;
  }

  // Limita a altura do canvas abaixo de 15.500px para evitar truncamento silencioso do Chrome em documentos longos
  const effectiveHeight = Math.max(naturalHeight, element.scrollHeight || pagePxHeight);
  const safeScale =
    effectiveHeight * 2 > 15200
      ? Math.max(1.25, Math.min(2, Math.floor((15200 / effectiveHeight) * 100) / 100))
      : 2;

  const opt = {
    margin: [0, 0, 0, 0],
    filename: safeFilename,
    image: { type: 'jpeg', quality: 0.97 },
    html2canvas: {
      scale: safeScale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: backgroundColor || '#ffffff',
      scrollX: 0,
      scrollY: 0,
      x: 0,
      y: 0,
      width: targetPxWidth,
      windowWidth: targetPxWidth,
      letterRendering: true,
      onclone: (clonedDoc: Document) => {
        // 1. Injetar todo CSS compilado inline no <head> do clone (imune a falhas de <link crossorigin>)
        if (cssText) {
          const styleEl = clonedDoc.createElement('style');
          styleEl.setAttribute('data-runa-pdf-styles', 'true');
          styleEl.textContent = cssText;
          clonedDoc.head.appendChild(styleEl);

          Array.from(clonedDoc.querySelectorAll('link[rel="stylesheet"]')).forEach((link) => {
            const href = (link as HTMLLinkElement).href;
            if (href && inlinedHrefs.has(href)) {
              link.remove();
            }
          });
        }

        // 2. Garantir dimensões exatas e sem clipping nos ancestrais do clone
        const clonedEl = clonedDoc.getElementById('editorial-doc');
        if (clonedEl) {
          clonedEl.style.width = `${targetPxWidth}px`;
          clonedEl.style.minWidth = `${targetPxWidth}px`;
          clonedEl.style.maxWidth = `${targetPxWidth}px`;
          clonedEl.style.boxSizing = 'border-box';
          clonedEl.style.margin = '0';
          clonedEl.style.border = 'none';
          clonedEl.style.boxShadow = 'none';
          clonedEl.style.overflow = 'visible';

          let parent = clonedEl.parentElement;
          while (parent && parent !== clonedDoc.body) {
            parent.style.maxWidth = 'none';
            parent.style.overflow = 'visible';
            parent.style.width = 'auto';
            parent.style.padding = '0';
            parent.style.margin = '0';
            parent = parent.parentElement;
          }
        }
      },
    },
    jsPDF: { unit: 'mm', format: jsPdfFormat, orientation: 'portrait' },
    pagebreak: {
      mode: ['css', 'legacy'],
      avoid: ['.page-break-avoid'],
    },
  };

  try {
    await html2pdf().set(opt).from(element).save();
  } finally {
    element.style.minHeight = prevMinHeight;
    for (const { svg, img } of swappedSvgs) {
      if (img.parentNode) {
        img.parentNode.replaceChild(svg, img);
      }
    }
  }
}
