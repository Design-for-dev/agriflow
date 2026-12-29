import fs from 'fs'; import { open } from '../pw/lib.mjs'
const W = process.argv[2], h = await open({ base: 'http://localhost:5198/' }), { p } = h
const save = async (n) => { await h.wait(400); fs.writeFileSync(`state/${n}.json`, JSON.stringify(await p.evaluate(() => ({ ...localStorage })))) }, s = async (n, f) => { await h.step(n, f); await save(n); console.log('saved', n) }
const photos = async () => { while (await p.locator('button:has-text("Take photo"):visible').count()) { await p.locator('button:has-text("Take photo"):visible').first().click(); await h.wait(60) } }
if (W === 'A') {
  await s('a1', async () => { await h.go('/buyer/delivery'); await h.click('Place order'); await h.wait(500) })
  await s('a2', async () => { await h.go('/co-op/orders/1054'); await p.locator('.bg-map > button:has-text("Mhasrul")').click(); await h.wait(450); await h.dialog('Use as main centre'); await h.wait(450); await h.click('Bring from another centre'); await h.exact('Start collection'); await h.dialog('Start collection') })
  await s('a3', async () => { await h.go('/centre/requests/1054'); await h.click('Accept and ask farms'); await h.wait(9000) })
  await s('a4', async () => { for (let i = 0; i < 4; i++) { if (!(await p.locator('button:text-is("Call"):visible').count())) break; await h.exact('Call', 0); await h.dialog('Yes,') } })
  await s('a5', async () => { await h.go('/staff'); await h.day('Thu 21 Jan') })
  await s('a6', async () => { for (let i = 0; i < 9; i++) { const c = p.locator('button:has-text("Check and weigh"):visible'); if (!(await c.count())) break; await c.click(); await h.wait(300); for (const b of await p.locator('button:text-is("All good"):visible').all()) await b.click(); await photos(); await h.click('Send to Mhasrul centre'); await h.wait(300); await p.locator('button:has-text("Go to"):visible, button:has-text("Next item"):visible, button:has-text("Drive to"):visible').first().click(); await h.wait(300) } await h.click('I unloaded everything') })
  await s('a7', async () => { await h.day('Fri 22 Jan') })
  await s('a8', async () => { await h.go('/buyer/orders/1054/track'); await h.click('It’s here'); for (const b of await p.locator('button:text-is("All fine"):visible').all()) await b.click(); await h.click('Accept 485 kg') })
  await s('a9', async () => { await p.locator('[role=checkbox]').click(); await p.fill('#sig', 'Asha Rao'); await h.click('Sign the contract') })
  await s('a10', async () => { await h.go('/buyer/invoices'); await h.day('Fri 5 Feb') })
} else {
  await s('b1', async () => { await h.go('/farmer'); await h.wait(1500); await h.click('Yes'); await h.wait(2500) })
  await s('b1b', async () => { await h.click('OK'); await h.wait(2500) })
  await s('b2', async () => { await h.go('/centre/requests/1042/short'); await h.click('Call Anita'); await h.dialog('Yes,'); await h.click('Call Mohan'); await h.dialog('Yes,') })
  await s('b3', async () => { await h.go('/centre/trips'); while (await p.locator('button:text-is("Approve trip"):visible').count()) { await h.exact('Approve trip'); await h.wait(500) } })
  await s('b4', async () => { await h.go('/staff'); await h.day('Thu 14 Jan') })
  await s('b5', async () => { await h.click('Check and weigh'); await h.wait(300); const g = p.locator('button:text-is("All good"):visible'), n = await g.count(); for (let i = 0; i < n; i++) await g.nth(i).click(); await h.exact('Some fail', 2); await h.wait(300); for (let i = 0; i < 3; i++) await p.locator('button[aria-label="More Did not pass"]').click(); await photos(); await h.click('Send to Mhasrul centre') })
  await s('b6', async () => { await h.go('/farmer'); await h.wait(3000); await h.click('Right'); await h.wait(2500) })
  await s('b7', async () => { await h.click('Keep them'); await h.wait(2500) })
  await s('b8', async () => { await h.day('Fri 15 Jan'); await h.wait(500) })
  await s('b9', async () => { await h.day('Mon 18 Jan'); await h.wait(3000); await h.shot('b9', false) })
}
await h.done()
