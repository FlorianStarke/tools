// Rotstift: reads and writes the PDFs. Runs in the background, so saving never holds up the pen.
importScripts('lib/pdf-lib.min.js');
const {PDFDocument, PDFName, PDFArray, PDFDict, PDFRef, PDFStream, PDFString, PDFHexString} = PDFLib;
const N = s => PDFName.of(s), KEY = N('RotstiftData'), docs = new Map(), FAST = {updateFieldAppearances: false, objectsPerTick: Infinity};
const read = b => PDFDocument.load(b, {updateMetadata: false, parseSpeed: Infinity});

// Takes our own notes off a page. A note that another program has moved is left to that program.
function take(page) {
  const list = page.node.lookup(N('Annots')), out = []; if (!(list instanceof PDFArray)) return out;
  for (let i = list.size() - 1; i >= 0; i--) {
    const ref = list.get(i), d = page.doc.context.lookup(ref), v = d instanceof PDFDict && d.lookup(KEY); if (!v?.decodeText) continue;
    const s = v.decodeText().replace(/^\uFEFF/, ''), f = s.split(';', 12); if (f[0] !== '1' || f.length < 12) continue;
    const r = d.lookup(N('Rect'), PDFArray).asRectangle(), now = [r.x, r.y, r.x + r.width, r.y + r.height], tol = 1 + .002 * (Math.abs(now[2]) + Math.abs(now[3]));
    if (now.some((q, k) => Math.abs(+f[3 + k] - q) > tol)) continue;
    out.unshift(s); list.remove(i);
    const ap = d.lookup(N('AP')), n = ap instanceof PDFDict && ap.get(N('N')); if (n instanceof PDFRef) page.doc.context.delete(n); if (ref instanceof PDFRef) page.doc.context.delete(ref);
  }
  return out;
}
function put(doc, page, a) {
  const x = doc.context, [l, b, r, t] = a.rect;
  const look = x.register(x.flateStream(a.ap, {Type: 'XObject', Subtype: 'Form', BBox: [l, b, r, t], Resources: {}}));
  const d = x.obj({Type: 'Annot', Subtype: a.text ? 'FreeText' : 'Ink', Rect: [l, b, r, t], F: 4, AP: {N: look}, P: page.ref});
  if (a.text) { d.set(N('Contents'), PDFHexString.fromText(a.contents.replace(/\n/g, '\r'))); d.set(N('DA'), PDFString.of(`${a.rgb.join(' ')} rg /Helv ${a.size} Tf`)); d.set(N('Border'), x.obj([0, 0, 0])); }
  else { d.set(N('C'), x.obj(a.rgb)); d.set(N('Border'), x.obj([0, 0, a.width])); d.set(N('InkList'), x.obj([a.ink])); }
  d.set(KEY, a.text ? PDFHexString.fromText(a.data) : PDFString.of(a.data));
  return x.register(d);
}
const api = {
  async open(id, bytes) {
    let doc; try { doc = await read(bytes); } catch (e) { throw Error(/encrypt/i.test(e?.message) ? 'protected' : 'unreadable'); }
    const notes = doc.getPages().map(take); let base = null;
    if (notes.some(n => n.length)) base = await doc.save(FAST);
    docs.set(id, base || bytes); return {notes, base};
  },
  // Always starts from the bytes that were opened, so saving many times never piles anything up.
  async save(id, pages) {
    const doc = await read(docs.get(id)), pg = doc.getPages();
    for (const [i, list] of pages) { const page = pg[i], refs = list.map(a => put(doc, page, a)); let A = page.node.lookup(N('Annots')); A = A instanceof PDFArray ? A.clone() : doc.context.obj([]); refs.forEach(r => A.push(r)); page.node.set(N('Annots'), A); }
    return doc.save(FAST);
  },
  close(id) { docs.delete(id); }
};
onmessage = async ({data: {n, fn, args}}) => { try { postMessage({n, v: await api[fn](...args)}); } catch (e) { postMessage({n, e: String(e?.message || e)}); } };
