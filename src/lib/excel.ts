/** Reads and writes simple Excel files in the browser: one sheet, text and numbers. An .xlsx file is a zip of small XML files. */
type Cell = string | number
const enc = new TextEncoder(), dec = new TextDecoder()
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const col = (i: number) => String.fromCharCode(65 + i)

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
/** Little-endian fields, as [value, bytes]. */
const pack = (f: [number, 2 | 4][]) => { const b = new Uint8Array(f.reduce((t, x) => t + x[1], 0)), v = new DataView(b.buffer); let p = 0; f.forEach(([n, w]) => { if (w === 2) v.setUint16(p, n, true); else v.setUint32(p, n, true); p += w }); return b }
function zip(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const body: Uint8Array[] = [], list: Uint8Array[] = [], day = (47 << 9) | (1 << 5) | 1; let at = 0
  for (const [n, s] of Object.entries(files)) {
    const name = enc.encode(n), data = enc.encode(s), same: [number, 2 | 4][] = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [day, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]]
    const head = pack([[0x04034b50, 4], ...same])
    body.push(head, name, data); list.push(pack([[0x02014b50, 4], [20, 2], ...same, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), name)
    at += head.length + name.length + data.length
  }
  const size = list.reduce((t, x) => t + x.length, 0), n = Object.keys(files).length
  const all = [...body, ...list, pack([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [size, 4], [at, 4], [0, 2]])], out = new Uint8Array(all.reduce((t, x) => t + x.length, 0)); let p = 0
  all.forEach((x) => { out.set(x, p); p += x.length })
  return out
}
async function unzip(b: Uint8Array): Promise<Record<string, string>> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out: Record<string, string> = {}
  let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('Not an Excel file')
  let p = v.getUint32(e + 16, true)
  for (let i = 0; i < v.getUint16(e + 10, true); i++) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), name = dec.decode(b.subarray(p + 46, p + 46 + nl)), at = v.getUint32(p + 42, true)
    if (/\.(xml|rels)$/.test(name)) { const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.slice(from, from + size); out[name] = how ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : dec.decode(raw) }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true)
  }
  return out
}

export function makeXlsx(rows: Cell[][], widths: number[] = []): Blob {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006'
  const sheet = rows.map((r, i) => `<row r="${i + 1}">${r.map((c, k) => typeof c === 'number' ? `<c r="${col(k)}${i + 1}"><v>${c}</v></c>` : `<c r="${col(k)}${i + 1}" t="inlineStr"><is><t>${esc(c)}</t></is></c>`).join('')}</row>`).join('')
  return new Blob([zip({
    '[Content_Types].xml': `${X}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="AgriFlow" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${X}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': `${X}<worksheet xmlns="${M}">${widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${sheet}</sheetData></worksheet>`,
  })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

/** Rows of the first sheet, or of a CSV file. */
export async function readSheet(file: File): Promise<string[][]> {
  const b = new Uint8Array(await file.arrayBuffer())
  if (b[0] !== 0x50 || b[1] !== 0x4b) {
    if (/\.xlsx?$/i.test(file.name)) throw new Error('Not an Excel file')
    return dec.decode(b).replace(/^\uFEFF/, '').split(/\r?\n/).filter((x) => x.trim()).map((x) => (x.match(/("([^"]|"")*"|[^,;\t]*)([,;\t]|$)/g) ?? []).slice(0, 12).map((c) => c.replace(/[,;\t]$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim()))
  }
  const f = await unzip(b), xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
  const shared = f['xl/sharedStrings.xml'] ? [...xml(f['xl/sharedStrings.xml']).getElementsByTagName('si')].map((x) => [...x.getElementsByTagName('t')].map((t) => t.textContent).join('')) : []
  const name = Object.keys(f).filter((k) => k.startsWith('xl/worksheets/') && k.endsWith('.xml')).sort()[0]
  if (!name) throw new Error('Not an Excel file')
  return [...xml(f[name]).getElementsByTagName('row')].map((r) => { const out: string[] = []; for (const c of r.getElementsByTagName('c')) { const at = [...(c.getAttribute('r') ?? 'A').replace(/\d/g, '')].reduce((t, x) => t * 26 + x.charCodeAt(0) - 64, 0) - 1, v = c.getElementsByTagName('v')[0]?.textContent ?? ''; out[at] = (c.getAttribute('t') === 's' ? shared[Number(v)] : c.getAttribute('t') === 'inlineStr' ? [...c.getElementsByTagName('t')].map((t) => t.textContent).join('') : v).trim() } return Array.from(out, (x) => x ?? '') }).filter((r) => r.some(Boolean))
}
export function saveFile(b: Blob, name: string) {
  const u = URL.createObjectURL(b), a = document.createElement('a')
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000)
}
