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
  const pageMmWidth = isMobile ? 118 : 297;
  const pageMmHeight = isMobile ? 210 : 420;
  // Altura exata de 1 página em px na mesma proporção do jsPDF (precisão flutuante evita deriva entre páginas)
  const pagePxHeight = targetPxWidth * (pageMmHeight / pageMmWidth);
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

  // Marca seções e blocos atômicos com IDs temporários para aplicar no clone do html2canvas
  // exatamente as mesmas quebras de página medidas no viewport-alvo (targetPxWidth).
  const taggedElements: HTMLElement[] = [];
  const allTargets = Array.from(
    element.querySelectorAll<HTMLElement>('[data-pdf-section], [data-pdf-atomic="true"]')
  );
  allTargets.forEach((node, idx) => {
    node.setAttribute('data-pdf-adj-id', String(idx));
    taggedElements.push(node);
  });

  // Medição inteligente de páginas dentro de um iframe oculto na largura EXATA do PDF (targetPxWidth):
  // Isso garante que media queries do Tailwind (md:, lg:) sejam avaliadas na largura real do PDF
  // (ex: 1123px no A3 ou 446px no Mobile) mesmo quando o usuário exporta a partir de um celular de 375px!
  const marginAdjustments = new Map<string, string>();
  let totalPages = 1;
  let exactTotalHeight = pagePxHeight - 2;

  const measureIframe = document.createElement('iframe');
  measureIframe.setAttribute('aria-hidden', 'true');
  measureIframe.style.position = 'fixed';
  measureIframe.style.left = '-99999px';
  measureIframe.style.top = '0';
  measureIframe.style.width = `${targetPxWidth}px`;
  measureIframe.style.height = `${pagePxHeight}px`;
  measureIframe.style.border = '0';
  measureIframe.style.visibility = 'hidden';
  measureIframe.style.pointerEvents = 'none';
  document.body.appendChild(measureIframe);

  try {
    const mDoc = measureIframe.contentDocument;
    if (mDoc) {
      mDoc.open();
      mDoc.write('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body></body></html>');
      mDoc.close();

      mDoc.documentElement.className = document.documentElement.className;
      mDoc.body.style.margin = '0';
      mDoc.body.style.padding = '0';
      mDoc.body.style.background = backgroundColor || '#ffffff';

      if (cssText) {
        const styleEl = mDoc.createElement('style');
        styleEl.textContent = cssText;
        mDoc.head.appendChild(styleEl);
      }

      // Mantém links externos (ex: Google Fonts) que não puderam ser lidos via cssRules
      Array.from(document.querySelectorAll('link[rel="stylesheet"]')).forEach((link) => {
        const href = (link as HTMLLinkElement).href;
        if (href && !inlinedHrefs.has(href)) {
          const cloneLink = mDoc.createElement('link');
          cloneLink.rel = 'stylesheet';
          cloneLink.href = href;
          mDoc.head.appendChild(cloneLink);
        }
      });

      const mEl = element.cloneNode(true) as HTMLElement;
      mEl.style.width = `${targetPxWidth}px`;
      mEl.style.minWidth = `${targetPxWidth}px`;
      mEl.style.maxWidth = `${targetPxWidth}px`;
      mEl.style.boxSizing = 'border-box';
      mEl.style.margin = '0';
      mEl.style.border = 'none';
      mEl.style.boxShadow = 'none';
      mEl.style.overflow = 'visible';
      mEl.style.minHeight = '0px';
      mEl.style.height = 'auto';
      mDoc.body.appendChild(mEl);

      if (mDoc.fonts && mDoc.fonts.ready) {
        await mDoc.fonts.ready.catch(() => {});
      }
      // Força reflow na largura exata do PDF antes das medições
      void mEl.offsetHeight;

      const pushNodeToNextPage = (node: HTMLElement, topPad: number): boolean => {
        const docTop = mEl.getBoundingClientRect().top;
        const nodeTop = node.getBoundingClientRect().top - docTop;
        const yInPage = ((nodeTop % pagePxHeight) + pagePxHeight) % pagePxHeight;
        if (yInPage <= topPad + 8) return false;
        const delta = Math.ceil(pagePxHeight - yInPage + topPad);
        const win = measureIframe.contentWindow || window;
        const currentMargin = parseFloat(win.getComputedStyle(node).marginTop) || 0;
        const nextMargin = `${currentMargin + delta}px`;
        node.style.marginTop = nextMargin;
        const adjId = node.getAttribute('data-pdf-adj-id');
        if (adjId) {
          marginAdjustments.set(adjId, nextMargin);
        }
        return true;
      };

      const topPad = isMobile ? 36 : 56;
      const bottomGuard = isMobile ? 36 : 56;
      const usablePageHeight = pagePxHeight - topPad - bottomGuard;

      const sections = Array.from(mEl.querySelectorAll<HTMLElement>('[data-pdf-section]'));
      // Executa até 3 passagens de estabilização até que ZERO seções ou blocos atômicos cruzem qualquer quebra de página
      for (let pass = 0; pass < 3; pass++) {
        let movedAny = false;

        for (const section of sections) {
          const docTop = mEl.getBoundingClientRect().top;
          const rect = section.getBoundingClientRect();
          const top = rect.top - docTop;
          const height = rect.height;
          if (height <= 0) continue;

          const yInPage = ((top % pagePxHeight) + pagePxHeight) % pagePxHeight;
          const remaining = pagePxHeight - yInPage - bottomGuard;

          if (height <= remaining) {
            continue;
          }

          if (height <= usablePageHeight) {
            if (pushNodeToNextPage(section, topPad)) {
              movedAny = true;
            }
          } else {
            if (yInPage > topPad + 80) {
              if (pushNodeToNextPage(section, topPad)) {
                movedAny = true;
              }
            }
            const atomics = Array.from(
              section.querySelectorAll<HTMLElement>('[data-pdf-atomic="true"]')
            ).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);

            for (const atomic of atomics) {
              const curDocTop = mEl.getBoundingClientRect().top;
              const aRect = atomic.getBoundingClientRect();
              const aTop = aRect.top - curDocTop;
              const aHeight = aRect.height;
              if (aHeight <= 0 || aHeight > usablePageHeight) continue;
              const aYInPage = ((aTop % pagePxHeight) + pagePxHeight) % pagePxHeight;
              const aRemaining = pagePxHeight - aYInPage - bottomGuard;
              if (aHeight > aRemaining) {
                if (pushNodeToNextPage(atomic, topPad)) {
                  movedAny = true;
                }
              }
            }
          }
        }

        if (!movedAny) break;
      }

      void mEl.offsetHeight;
      const finalDocTop = mEl.getBoundingClientRect().top;
      let maxContentBottom = 0;
      for (const section of sections) {
        const bottom = section.getBoundingClientRect().bottom - finalDocTop;
        if (bottom > maxContentBottom) maxContentBottom = bottom;
      }
      const contentHeight = maxContentBottom > 0 ? maxContentBottom + bottomGuard : mEl.scrollHeight;
      totalPages = Math.max(1, Math.ceil(contentHeight / pagePxHeight));
      // Subtrai 2px da altura total para evitar que arredondamentos do jsPDF criem 1 página vazia extra
      exactTotalHeight = Math.floor(totalPages * pagePxHeight) - 2;
    }
  } finally {
    measureIframe.remove();
  }

  // Limita altura e área total do canvas para evitar páginas em branco silenciosas no iOS Safari
  // (iOS limita canvas a ~16.7 megapixels) e no Chrome (limite ~16k px de altura).
  const isTouchOrSmallDevice =
    typeof window !== 'undefined' &&
    (/iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768);
  const maxCanvasArea = isTouchOrSmallDevice ? 13_500_000 : 28_000_000;
  const effectiveHeight = Math.max(exactTotalHeight, pagePxHeight);
  const maxDimScale = 15200 / effectiveHeight;
  const maxAreaScale = Math.sqrt(maxCanvasArea / (targetPxWidth * effectiveHeight));
  const safeScale = Math.max(
    1,
    Math.min(2, Math.floor(Math.min(maxDimScale, maxAreaScale) * 100) / 100)
  );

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
      height: exactTotalHeight,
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

        // 2. Garantir dimensões exatas, aplicar as quebras de página medidas e remover clipping nos ancestrais.
        // IMPORTANTE: html2pdf clona #editorial-doc dentro de .html2pdf__container, gerando DOIS nós com id="editorial-doc".
        // Usar querySelectorAll garante que o clone dentro de .html2pdf__container (que é o realmente renderizado) receba os ajustes!
        const clonedEls = Array.from(clonedDoc.querySelectorAll<HTMLElement>('#editorial-doc'));
        for (const clonedEl of clonedEls) {
          clonedEl.style.width = `${targetPxWidth}px`;
          clonedEl.style.minWidth = `${targetPxWidth}px`;
          clonedEl.style.maxWidth = `${targetPxWidth}px`;
          clonedEl.style.minHeight = '0px';
          clonedEl.style.height = `${exactTotalHeight}px`;
          clonedEl.style.paddingBottom = '0px';
          clonedEl.style.boxSizing = 'border-box';
          clonedEl.style.margin = '0';
          clonedEl.style.border = 'none';
          clonedEl.style.boxShadow = 'none';
          clonedEl.style.overflow = 'visible';

          marginAdjustments.forEach((marginTop, adjId) => {
            const targetNode = clonedEl.querySelector<HTMLElement>(`[data-pdf-adj-id="${adjId}"]`);
            if (targetNode) {
              targetNode.style.marginTop = marginTop;
            }
          });

          let parent = clonedEl.parentElement;
          while (parent && parent !== clonedDoc.body) {
            if (!parent.classList.contains('html2pdf__container')) {
              parent.style.maxWidth = 'none';
              parent.style.overflow = 'visible';
              parent.style.width = 'auto';
              parent.style.padding = '0';
              parent.style.margin = '0';
            }
            parent = parent.parentElement;
          }
        }
      },
    },
    jsPDF: { unit: 'mm', format: jsPdfFormat, orientation: 'portrait' },
    // Paginação já calculada com precisão pixel a pixel no iframe de medição acima
    pagebreak: { mode: [] as any },
  };

  try {
    const worker = html2pdf().set(opt).from(element).toPdf();
    const pdf = await worker.get('pdf');
    while (pdf && pdf.internal && pdf.internal.getNumberOfPages() > totalPages) {
      pdf.deletePage(pdf.internal.getNumberOfPages());
    }
    pdf.save(safeFilename);
  } finally {
    for (const node of taggedElements) {
      node.removeAttribute('data-pdf-adj-id');
    }
    for (const { svg, img } of swappedSvgs) {
      if (img.parentNode) {
        img.parentNode.replaceChild(svg, img);
      }
    }
  }
}
