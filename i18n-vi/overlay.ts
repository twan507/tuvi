/**
 * Tầng dịch hiển thị (DOM overlay) cho giao diện tiếng Việt.
 * Chạy hoàn toàn phía trình duyệt sau khi React hydrate xong.
 */
import { CAU, UI_ERROR_CAU } from './tu-dien/cau';
import { CAU_DIA_DANH_VIETNAM_OVERRIDE } from './tu-dien/dia-danh';
import { matchGroupedMau, matchMau } from './tu-dien/mau';
import {
  THIEN_CAN,
  DIA_CHI,
  THUAT_NGU,
  THUAT_NGU_KEYS_BY_LEN,
  THUAT_NGU_NHOM,
} from './tu-dien/thuat-ngu';

const HAN_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const HAN_GLOBAL_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/g;
const SENTENCE_PUNCT_RE = /[。，；！？「」『』《》]/;

const SKIP_TAGS = new Set(['INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'NOSCRIPT']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;

const SINGLE_CHAR_STANDALONE_GROUPS = new Set([
  'độ sáng',
  'giới tính',
  'tứ hóa',
  'sao',
]);

function normalizeZhKey(s: string): string {
  return s
    .replace(/\s+/g, ' ')
    .replace(/([\u3400-\u9FFF\uF900-\uFAFF。，、；：！？「」『』《》〈〉（）〔〕【】—…·])\s+([\u3400-\u9FFF\uF900-\uFAFF。，、；：！？「」『』《》〈〉（）〔〕【】—…·])/g, '$1$2')
    .replace(/([\u3400-\u9FFF\uF900-\uFAFF。，、；：！？「」『』《》〈〉（）〔〕【】—…·])\s+([\u3400-\u9FFF\uF900-\uFAFF。，、；：！？「」『』《》〈〉（）〔〕【】—…·])/g, '$1$2')
    .replace(/([。，、；：！？「」『』《》〈〉（）〔〕【】])\s+/g, '$1')
    .replace(/\s+([。，、；：！？「」『』《》〈〉（）〔〕【】])/g, '$1')
    .trim();
}

const CAU_NORM: Record<string, string> = {};
for (const [k, v] of Object.entries(CAU)) {
  const nk = normalizeZhKey(k);
  if (!(nk in CAU_NORM)) CAU_NORM[nk] = v;
}

const origTextMap = new WeakMap<Text, string>();
const lastWrittenMap = new WeakMap<Text, string>();
const groupedElements = new WeakSet<Element>();
const readingContainers = new WeakSet<Element>();

const missingSet = new Set<string>();
let observer: MutationObserver | null = null;
const pendingNodes = new Set<Node>();
let rafScheduled = false;

declare global {
  interface Window {
    __viMissing?: Set<string>;
    __viOverlayInstalled?: boolean;
  }
}

function isDevEnv(): boolean {
  if (typeof window === 'undefined') return false;
  if (process.env.NODE_ENV !== 'production') return true;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

function syncMissingToDom(): void {
  if (typeof document === 'undefined' || !isDevEnv()) return;
  try {
    document.documentElement.dataset.viMissing = JSON.stringify(Array.from(missingSet));
  } catch {
    // bỏ qua nếu môi trường không cho ghi dataset
  }
}

function recordMissing(raw: string): void {
  const s = raw.trim();
  if (!s || !HAN_RE.test(s)) return;
  if (!missingSet.has(s)) {
    missingSet.add(s);
    syncMissingToDom();
  }
}

function isHanChar(ch: string): boolean {
  return HAN_RE.test(ch);
}

function countHanChars(s: string): number {
  const m = s.match(HAN_GLOBAL_RE);
  return m ? m.length : 0;
}

function isSkippableElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    if (cur.hasAttribute('data-vi-skip')) return true;
    if (cur instanceof HTMLElement && cur.isContentEditable) return true;
    cur = cur.parentElement;
  }
  return false;
}

function checkAndMarkReadingContainer(el: Element): boolean {
  if (readingContainers.has(el)) return true;
  const cls = el.className;
  if (typeof cls !== 'string') return false;

  if (cls.includes('space-y-0.5')) {
    const prev = el.previousElementSibling;
    const prevTxt = prev ? getOriginalElementText(prev) : '';
    if (prevTxt.includes('命理解读') || prevTxt.includes('Luận giải lá số')) {
      readingContainers.add(el);
      return true;
    }
  }

  if (cls.includes('whitespace-pre-wrap')) {
    const prev = el.previousElementSibling;
    const prevTxt = prev ? getOriginalElementText(prev) : '';
    if (prevTxt.includes('命理师') || prevTxt.includes('Luận giải ·')) {
      readingContainers.add(el);
      return true;
    }
  }

  // Khung nội dung AI /heming (<AiContent>) ngay sau tiêu đề "合盘分析 · HEMING"
  if (el instanceof HTMLElement && el.style.flexDirection === 'column' && el.style.gap === '4px') {
    const prev = el.previousElementSibling;
    const prevTxt = prev ? getOriginalElementText(prev) : '';
    if (prevTxt.includes('合盘分析 · HEMING') || prevTxt.includes('HỢP LÁ SỐ · HEMING')) {
      readingContainers.add(el);
      return true;
    }
  }

  return false;
}

function isProtectedOriginalNode(node: Node): boolean {
  const el = node instanceof Element ? node : node.parentElement;
  if (!el) return false;

  // 1. Nguyên văn đoạn cổ thư trong /library/[book]/[chapter]
  const p = el.closest('p');
  if (p && p.closest('article')) {
    const row = p.parentElement;
    const container = row?.parentElement;
    if (container && container.id && /^gusuifu|^quanji|^quanshu|^\w+-\d+/.test(container.id)) {
      return true;
    }
  }

  // Các khối "白话" / "倪师注" nếu có trong /library/[book]/[chapter] (giữ nguyên nội dung chú)
  if (node.nodeType === Node.TEXT_NODE && el.tagName === 'DIV') {
    const block = el.parentElement;
    const firstChild = el.firstElementChild;
    if (block && block.id && block.closest('article') && firstChild) {
      const labelOrig = getOriginalElementText(firstChild).trim();
      if (labelOrig === '白话' || labelOrig === 'Bạch thoại' || labelOrig === '倪师注' || labelOrig === 'Chú giải thầy Nghê') {
        if (node !== firstChild.firstChild && !firstChild.contains(node)) {
          return true;
        }
      }
    }
  }

  // 2. Trang /library/search: giữ nguyên từ khóa truy vấn <h1>, đoạn trích kết quả và từ khóa mẫu chữ Hán
  const h1 = el.closest('h1');
  if (h1) {
    const prev = h1.previousElementSibling;
    const prevTxt = prev ? getOriginalElementText(prev) : '';
    if (prevTxt.includes('搜索关键词') || prevTxt.includes('Từ khóa tìm kiếm')) {
      const origH1 = normalizeZhKey(getOriginalElementText(h1));
      if (origH1 !== '「（空）」') return true;
    }
  }

  let cur: Element | null = el;
  while (cur) {
    if (
      cur.tagName === 'DIV' &&
      cur.parentElement?.tagName === 'A' &&
      cur.parentElement.getAttribute('href')?.startsWith('/library/') &&
      cur.parentElement.getAttribute('href')?.includes('#') &&
      cur.previousElementSibling !== null
    ) {
      return true;
    }
    cur = cur.parentElement;
  }

  const origElText = getOriginalElementText(el).trim();
  if (el.tagName === 'SPAN' && origElText === '七杀朝斗 / 双禄朝垣 / 化忌 / 紫微 / 命宫 / 机月同梁') {
    return true;
  }

  // 3. Ấn triện đỏ "王多鱼印" trên ScrollIntro (/preview)
  cur = el;
  while (cur) {
    if (cur instanceof HTMLElement) {
      const bg = cur.style.background || '';
      if ((bg.includes('#a8302a') || bg.includes('168, 48, 42')) && getOriginalElementText(cur).replace(/\s+/g, '') === '王多鱼印') {
        return true;
      }
      // Huy hiệu tròn chữ "紫" trên ShareCardCanvas
      if (cur.id === 'share-card' && el instanceof HTMLElement && el.style.borderRadius === '50%' && origElText === '紫') {
        return true;
      }
    }
    cur = cur.parentElement;
  }

  return false;
}

function isInsideReadingContainer(node: Node): boolean {
  let cur: Element | null = node instanceof Element ? node : node.parentElement;
  while (cur) {
    if (checkAndMarkReadingContainer(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function getOriginalText(node: Text): string {
  const cur = node.nodeValue ?? '';
  const last = lastWrittenMap.get(node);
  if (last === undefined || cur !== last) {
    origTextMap.set(node, cur);
    lastWrittenMap.delete(node);
    return cur;
  }
  return origTextMap.get(node) ?? cur;
}

function getOriginalElementText(el: Element): string {
  let out = '';
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      out += getOriginalText(child as Text);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      out += getOriginalElementText(child as Element);
    }
  }
  return out;
}

function writeTextNode(node: Text, value: string): void {
  const cur = node.nodeValue ?? '';
  if (cur === value) {
    lastWrittenMap.set(node, value);
    return;
  }
  lastWrittenMap.set(node, value);
  node.nodeValue = value;
}

/**
 * Ghép thuật ngữ cho chuỗi ngắn (<= 12 chữ Hán, không dấu câu).
 * Chỉ nhận kết quả nếu sau khi thay không còn bất kỳ chữ Hán nào.
 */
function composeTerms(core: string): string | null {
  if (SENTENCE_PUNCT_RE.test(core)) return null;
  if (countHanChars(core) > 12) return null;

  let out = '';
  let i = 0;
  let lastWasWord = false;

  while (i < core.length) {
    const ch = core[i];
    if (!isHanChar(ch)) {
      out += ch;
      lastWasWord = /[\p{L}\p{N}]/u.test(ch);
      i += 1;
      continue;
    }

    let matchedKey: string | null = null;
    for (const key of THUAT_NGU_KEYS_BY_LEN) {
      if (!core.startsWith(key, i)) continue;
      if (key.length === 1) {
        const nhom = THUAT_NGU_NHOM[key];
        const prevIsHan = i > 0 && isHanChar(core[i - 1]);
        const nextIsHan = i + 1 < core.length && isHanChar(core[i + 1]);
        if (nhom === 'thiên can') {
          if (prevIsHan) continue;
          if (nextIsHan && !DIA_CHI[core[i + 1]]) continue;
        } else if (nhom === 'địa chi') {
          if (nextIsHan) continue;
          if (prevIsHan && !THIEN_CAN[core[i - 1]]) continue;
        } else if (SINGLE_CHAR_STANDALONE_GROUPS.has(nhom)) {
          if (prevIsHan || nextIsHan) continue;
        } else {
          if (prevIsHan || nextIsHan) continue;
        }
      }
      matchedKey = key;
      break;
    }

    if (!matchedKey) return null;
    const vi = THUAT_NGU[matchedKey];
    if (!vi) return null;

    if (lastWasWord && out.length > 0 && !/\s$/.test(out)) {
      out += ' ';
    }
    out += vi;
    lastWasWord = true;
    i += matchedKey.length;
  }

  if (HAN_RE.test(out)) return null;
  return out;
}

function isVietnamProvinceContext(node: Node): boolean {
  const el = node instanceof Element ? node : node.parentElement;
  const form = el?.closest('form');
  if (!form) return false;
  const selects = form.querySelectorAll('select');
  for (const sel of Array.from(selects)) {
    if (sel instanceof HTMLSelectElement && sel.value === '辽宁省') {
      return true;
    }
  }
  return false;
}

export function translateString(
  raw: string,
  opts?: { inReading?: boolean; nextIsElement?: boolean; vietnamContext?: boolean },
): string | null {
  if (!HAN_RE.test(raw)) {
    if (!opts?.inReading && /^[。：，、]+$/.test(raw.trim())) {
      const lead = raw.match(/^\s*/)?.[0] ?? '';
      const trail = raw.match(/\s*$/)?.[0] ?? '';
      const corePunct = raw.trim();
      if (corePunct === '。') return `${lead}.${trail}`;
      if (corePunct === '：') return `${lead}: ${trail}`;
      if (corePunct === '，' || corePunct === '、') return `${lead}, ${trail}`;
    }
    return null;
  }

  const lead = raw.match(/^\s*/)?.[0] ?? '';
  const trail = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.slice(lead.length, raw.length - trail.length);
  if (!core) return null;

  if (opts?.inReading) {
    const errVi = UI_ERROR_CAU[core];
    if (errVi !== undefined) return `${lead}${errVi}${trail}`;
    recordMissing(core);
    return null;
  }

  // Ngữ cảnh đặc biệt ở ô trung tâm lá số: "命宫 申" / "身宫 辰"
  if (opts?.nextIsElement) {
    if (core === '命宫') return `${lead}Cung Mệnh${trail}`;
    if (core === '身宫') return `${lead}Cung Thân${trail}`;
  }

  if (opts?.vietnamContext && CAU_DIA_DANH_VIETNAM_OVERRIDE[core] !== undefined) {
    return `${lead}${CAU_DIA_DANH_VIETNAM_OVERRIDE[core]}${trail}`;
  }

  if (CAU[core] !== undefined) {
    return `${lead}${CAU[core]}${trail}`;
  }

  const normCore = normalizeZhKey(core);
  if (CAU_NORM[normCore] !== undefined) {
    return `${lead}${CAU_NORM[normCore]}${trail}`;
  }

  const mauVi = matchMau(core, { vietnamContext: opts?.vietnamContext });
  if (mauVi !== null) {
    return `${lead}${mauVi}${trail}`;
  }

  if (THUAT_NGU[core] !== undefined) {
    return `${lead}${THUAT_NGU[core]}${trail}`;
  }

  const composed = composeTerms(core);
  if (composed !== null) {
    return `${lead}${composed}${trail}`;
  }

  recordMissing(core);
  return null;
}

function getPureTextNodes(el: Element): Text[] | null {
  const texts: Text[] = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      texts.push(child as Text);
    } else if (child.nodeType === Node.COMMENT_NODE) {
      continue;
    } else {
      return null;
    }
  }
  return texts.length >= 2 ? texts : null;
}

function processGroupedElement(el: Element): boolean {
  if (isSkippableElement(el) || isInsideReadingContainer(el) || isProtectedOriginalNode(el)) return false;
  const textNodes = getPureTextNodes(el);
  if (!textNodes) {
    // Riêng trong #share-card (dòng ngày sinh giờ sinh đứng trước <span>·</span>), gộp các text node liền kề đầu phần tử
    if (el.closest('#share-card') && el.childNodes.length >= 2) {
      const leadTexts: Text[] = [];
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          leadTexts.push(child as Text);
        } else if (child.nodeType === Node.COMMENT_NODE) {
          continue;
        } else {
          break;
        }
      }
      if (leadTexts.length >= 2) {
        const combined = leadTexts.map(getOriginalText).join('');
        const lead = combined.match(/^\s*/)?.[0] ?? '';
        const trail = combined.match(/\s*$/)?.[0] ?? '';
        const core = combined.slice(lead.length, combined.length - trail.length);
        const runVi = matchGroupedMau(core);
        if (runVi !== null) {
          groupedElements.add(el);
          writeTextNode(leadTexts[0], `${lead}${runVi}${trail}`);
          for (let i = 1; i < leadTexts.length; i++) {
            writeTextNode(leadTexts[i], '');
          }
          return false; // tiếp tục duyệt các phần tử con phía sau trong dòng đó
        }
      }
    }
    return false;
  }

  const combined = textNodes.map(getOriginalText).join('');
  if (!HAN_RE.test(combined) && !combined.includes('（')) return false;

  const lead = combined.match(/^\s*/)?.[0] ?? '';
  const trail = combined.match(/\s*$/)?.[0] ?? '';
  const core = combined.slice(lead.length, combined.length - trail.length);

  const vietnamContext = isVietnamProvinceContext(el);
  const groupedVi =
    (vietnamContext ? CAU_DIA_DANH_VIETNAM_OVERRIDE[core] : undefined) ??
    CAU[core] ??
    CAU_NORM[normalizeZhKey(core)] ??
    matchGroupedMau(core, { vietnamContext });
  if (groupedVi == null) return false;

  groupedElements.add(el);
  writeTextNode(textNodes[0], `${lead}${groupedVi}${trail}`);
  for (let i = 1; i < textNodes.length; i++) {
    writeTextNode(textNodes[i], '');
  }
  return true;
}

function processTextNode(node: Text): void {
  const parent = node.parentElement;
  if (!parent || isSkippableElement(parent) || isProtectedOriginalNode(node)) return;

  if (groupedElements.has(parent)) {
    if (processGroupedElement(parent)) return;
  }

  const orig = getOriginalText(node);
  const inReading = isInsideReadingContainer(node);
  if (!HAN_RE.test(orig) && (inReading || !/^[。：，、]+$/.test(orig.trim()))) return;

  const nextIsElement = node.nextSibling?.nodeType === Node.ELEMENT_NODE;
  const vietnamContext = isVietnamProvinceContext(node);
  const translated = translateString(orig, { inReading, nextIsElement, vietnamContext });
  if (translated !== null) {
    writeTextNode(node, translated);
  }
}

function processAttributes(el: Element): void {
  if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') return;
  for (const attr of TRANSLATABLE_ATTRS) {
    const val = el.getAttribute(attr);
    if (!val || !HAN_RE.test(val)) continue;
    const translated = translateString(val);
    if (translated !== null && translated !== val) {
      el.setAttribute(attr, translated);
    }
  }
}

function translateHeadMeta(): void {
  if (document.title && HAN_RE.test(document.title) && !document.title.startsWith('Tìm kiếm “')) {
    const nextTitle = translateString(document.title);
    if (nextTitle !== null && nextTitle !== document.title) {
      document.title = nextTitle;
    }
  }
  const metas = document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"]');
  for (const meta of Array.from(metas)) {
    const content = meta.getAttribute('content');
    if (content && HAN_RE.test(content) && !content.startsWith('Tìm kiếm “')) {
      const next = translateString(content);
      if (next !== null && next !== content) {
        meta.setAttribute('content', next);
      }
    }
  }
}

function walkAndTranslate(root: Node): void {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text);
    return;
  }

  if (!(root instanceof Element)) return;
  if (isProtectedOriginalNode(root)) return;
  processAttributes(root);
  if (isSkippableElement(root)) return;

  if (processGroupedElement(root)) {
    return;
  }

  for (const child of Array.from(root.childNodes)) {
    walkAndTranslate(child);
  }
}

function flushPending(): void {
  rafScheduled = false;
  const batch = Array.from(pendingNodes);
  pendingNodes.clear();

  for (const node of batch) {
    if (!node.isConnected) continue;
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (parent && getPureTextNodes(parent) && processGroupedElement(parent)) {
        continue;
      }
      processTextNode(node as Text);
    } else if (node instanceof Element) {
      walkAndTranslate(node);
    }
  }

  translateHeadMeta();
  syncMissingToDom();
}

function scheduleFlush(): void {
  if (rafScheduled) return;
  rafScheduled = true;
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(flushPending);
  } else {
    setTimeout(flushPending, 16);
  }
}

function injectLayoutStyles(): void {
  if (document.getElementById('i18n-vi-layout')) return;
  const style = document.createElement('style');
  style.id = 'i18n-vi-layout';
  style.textContent = `
    /* Đảm bảo 4 cột lưới lá số luôn đều nhau (25% x 4), không bị chữ Việt dài kéo giãn cột */
    [style*="grid-template-columns: repeat(4"] {
      grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
      width: 100%;
    }

    [style*="grid-template-columns: repeat(4"] > div {
      min-width: 0;
      overflow: hidden;
      overflow-wrap: break-word;
    }

    /* Phân biệt rõ huy hiệu cung Thân với tên địa chi Thân */
    span.border.rounded {
      font-family: -apple-system, 'Segoe UI', sans-serif;
      font-weight: 600;
      letter-spacing: 0;
    }

    /* Ẩn huy hiệu [Mệnh] bị lặp bên cạnh tên cung Mệnh */
    span[class*="text-amber-500/80"][class*="border-amber-500/30"] {
      display: none !important;
    }

    @media (max-width: 640px) {
      [style*="grid-template-columns: repeat(4"] > div > div {
        padding: 4px !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .pr-8 {
        padding-right: 26px !important;
        flex-wrap: wrap;
        gap: 2px !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .text-\\[13px\\] {
        font-size: 10.5px !important;
        line-height: 1.2 !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .text-\\[10px\\] {
        font-size: 8.5px !important;
        line-height: 1.2 !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .text-\\[9px\\] {
        font-size: 7.5px !important;
        line-height: 1.2 !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .text-\\[8px\\] {
        font-size: 7px !important;
        line-height: 1.15 !important;
      }
      [style*="grid-template-columns: repeat(4"] > div .flex.items-center {
        flex-wrap: wrap;
      }
      .grid.grid-cols-6 > button {
        font-size: 9px !important;
        padding-left: 2px;
        padding-right: 2px;
      }
      .rounded-xl.p-1.gap-1 button,
      .rounded-xl.p-1.gap-1 span.font-mono {
        font-size: 9px !important;
        white-space: nowrap;
      }
    }
  `;
  document.head.appendChild(style);
}

function applyNoTranslateGuards(): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (html) {
    if (html.lang !== 'vi') html.lang = 'vi';
    if (html.getAttribute('translate') !== 'no') html.setAttribute('translate', 'no');
    if (!html.classList.contains('notranslate')) html.classList.add('notranslate');
  }
  if (document.head && !document.head.querySelector('meta[name="google"][content="notranslate"]')) {
    const meta = document.createElement('meta');
    meta.name = 'google';
    meta.content = 'notranslate';
    document.head.appendChild(meta);
  }
}

function startOverlay(): void {
  if (!document.body) return;

  applyNoTranslateGuards();
  injectLayoutStyles();

  if (isDevEnv()) {
    window.__viMissing = missingSet;
    syncMissingToDom();
  }

  translateHeadMeta();
  walkAndTranslate(document.body);
  syncMissingToDom();

  if (observer) observer.disconnect();
  observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'characterData') {
        pendingNodes.add(m.target);
      } else if (m.type === 'attributes') {
        pendingNodes.add(m.target);
      } else if (m.type === 'childList') {
        if (m.target instanceof HTMLSelectElement) {
          pendingNodes.add(m.target);
        } else if (m.target instanceof Element && getPureTextNodes(m.target)) {
          pendingNodes.add(m.target);
        }
        for (const added of Array.from(m.addedNodes)) {
          pendingNodes.add(added);
        }
      }
    }
    if (pendingNodes.size > 0) {
      scheduleFlush();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...TRANSLATABLE_ATTRS],
  });

  if (document.head) {
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
}

function scheduleStart(): void {
  const run = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => startOverlay(), { timeout: 300 });
    } else {
      setTimeout(startOverlay, 120);
    }
  };

  if (document.readyState === 'complete') {
    run();
  } else {
    window.addEventListener('load', run, { once: true });
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  applyNoTranslateGuards();
  if (!window.__viOverlayInstalled) {
    window.__viOverlayInstalled = true;
    scheduleStart();
  }
}
