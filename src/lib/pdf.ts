import { BUYERS, COOP_NAME, PLACES } from '@/data/story'
import { day, inr } from './format'
import type { Invoice } from '@/store/derive'

/** Builds a small one-page PDF in the browser. The built-in PDF font has no rupee sign, so amounts say Rs. */
function build(v: Invoice) {
  const T: string[] = [], put = (x: number, y: number, s: string, b = false, z = 11) => T.push(`BT /${b ? 'B' : 'R'} ${z} Tf ${x} ${y} Td (${s.replace(/₹/g, 'Rs ').replace(/−/g, '-').replace(/’/g, "'").replace(/([()\\])/g, '\\$1')}) Tj ET`)
  put(50, 780, `Invoice ${v.id}`, true, 20); put(50, 758, 'Example from a design prototype. Not a real bill.', false, 10)
  put(50, 720, `From: ${COOP_NAME}`); put(50, 703, `To: ${BUYERS.amart.name}, ${PLACES[0].name}, ${PLACES[0].address}`)
  put(50, 678, v.order ? `Order ${v.order}, delivered ${day(v.day)}` : `One bill for December, sent ${day(v.day)}`); put(50, 661, v.paid ? `Paid on ${day(v.paid)}` : `Pay by ${day(v.due)}`, true)
  let y = 622
  ;([['Item', 50], ['Accepted', 250], ['Price', 350], ['Total', 460]] as const).forEach(([s, x]) => put(x, y, s, true))
  v.lines.forEach((l) => { y -= 22; put(50, y, l.crop); put(250, y, `${l.kg} kg`); put(350, y, `${inr(l.price)} a kg`); put(460, y, inr(l.kg * l.price)) })
  if (v.extra) { y -= 22; put(50, y, 'Extra transport, as agreed'); put(460, y, inr(v.extra)) }
  v.rejected.forEach((l) => { y -= 22; put(50, y, `Not billed: ${l.kg} kg of ${l.crop.toLowerCase()} (${l.why.toLowerCase()})`, false, 10) })
  y -= 34; put(350, y, 'Delivery'); put(460, y, 'Included'); y -= 24; put(350, y, 'Total', true, 14); put(460, y, inr(v.total), true, 14)
  const c = T.join('\n'), font = (n: string) => `<< /Type /Font /Subtype /Type1 /BaseFont /${n} >>`
  const O = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /R 5 0 R /B 6 0 R >> >> >>', `<< /Length ${c.length} >>\nstream\n${c}\nendstream`, font('Helvetica'), font('Helvetica-Bold')]
  let out = '%PDF-1.4\n'
  const at = O.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p }), x = out.length
  return `${out}xref\n0 7\n0000000000 65535 f \n${at.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`
}
export function savePdf(v: Invoice) {
  const u = URL.createObjectURL(new Blob([build(v)], { type: 'application/pdf' })), a = document.createElement('a')
  a.href = u; a.download = `${v.id}.pdf`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000)
}
