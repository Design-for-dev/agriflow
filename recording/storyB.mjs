import { open } from './lib.mjs'
const h = await open(), { p } = h, s = h.step
await s('suresh', async () => { await h.go('/farmer'); await h.wait(1500); await h.shot('B1', false); await h.click('Yes'); await h.wait(2500); await h.shot('B2', false) })
await s('short', async () => { await h.go('/centre/requests/1042/short'); await h.click('Call Anita'); await h.dialog('Yes,'); await h.shot('B3'); await h.click('Call Mohan'); await h.dialog('Yes,'); await h.shot('B4') })
await s('trips', async () => { await h.go('/centre/trips'); await h.shot('B5'); while (await p.locator('button:text-is("Approve trip"):visible').count()) { await h.exact('Approve trip'); await h.wait(500) } await h.shot('B6') })
await s('day14', async () => { await h.go('/staff'); await h.day('Thu 14 Jan'); await h.shot('B7'); await h.click('Check and weigh'); await h.wait(300); const g = p.locator('button:text-is("All good"):visible'); const n = await g.count(); for (let i = 0; i < n; i++) await g.nth(i).click(); await h.exact('Some fail', 2); await h.wait(300); for (let i = 0; i < 3; i++) await p.locator('button[aria-label="More Did not pass"]').click(); while (await p.locator('button:has-text("Take photo"):visible').count()) { await p.locator('button:has-text("Take photo"):visible').first().click(); await h.wait(60) } await h.shot('B8'); await h.click('Send to Mhasrul centre'); await h.shot('B9') })
await s('agree', async () => { await h.go('/farmer'); await h.wait(3000); await h.shot('B10', false); await h.click('Right'); await h.wait(2500); await h.shot('B11', false) })
await s('invoice', async () => { const t = await p.locator('main button:visible').allInnerTexts(); console.log(JSON.stringify(t.slice(-8))) })
await s('money', async () => { await h.go('/farmer/payments'); await h.shot('B12', false); await h.go('/centre/requests/1042'); await h.shot('B13'); await h.go('/co-op/orders/1042'); await h.shot('B14'); await h.has('37 kg') })
await s('day18', async () => { await h.go('/farmer'); await h.day('Mon 18 Jan'); await h.wait(3000); await h.shot('B15', false); await h.go('/farmer/payments'); await h.shot('B16', false); await h.has('814') })
await h.done()
