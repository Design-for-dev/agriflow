import fs from 'fs'; import { open } from '../pw/lib.mjs'
const W = process.argv[2], h = await open({ base: 'http://localhost:5198/' }), { p } = h
const load = async (n) => { const d = JSON.parse(fs.readFileSync(`state/${n}.json`)); await p.evaluate((d) => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]) }, d); await p.reload(); await h.wait(700) }
const save = async (n) => { await h.wait(400); fs.writeFileSync(`state/${n}.json`, JSON.stringify(await p.evaluate(() => ({ ...localStorage })))) }
const T = async (n = 900) => console.log('>>', (await p.evaluate(() => (document.querySelector('[role=dialog]') ?? document.querySelector('main') ?? document.body).innerText)).replace(/\n+/g, ' | ').slice(0, n))
if (W === 'late') { await load('b7'); await h.go('/farmer'); await h.step('late', async () => { await p.locator('button:has-text("Try a problem")').click(); await h.wait(300); await p.locator('button:has-text("money is late"), [role=menuitem]:has-text("money is late")').first().click(); await h.wait(500); await h.day('Mon 18 Jan'); await h.wait(3500); await save('b9late'); await T(3000); await h.shot('late', false) }) }
if (W === 'plan') { await load('a1'); await h.go('/co-op/orders/1054'); await h.step('plan', async () => { await p.locator('.bg-map > button:has-text("Mhasrul")').click(); await h.wait(450); await h.dialog('Use as main centre'); await h.wait(450); await h.click('Send the rest later'); await h.wait(500); const t = await p.locator('main button:visible').allInnerTexts(); console.log(JSON.stringify(t.slice(-14))); await T(4200) }) }
if (W === 'van') { await load('b4'); await p.setViewportSize({ width: 390, height: 800 }); await h.go('/staff'); await h.step('van', async () => { await h.click('Something went wrong'); await h.wait(500); await T(); await p.locator('[role=dialog] button:visible').nth(0).click(); await h.wait(600); await T(); await h.shot('van', false) }) }
if (W === 'misc') {
  await load('b1b'); await h.go('/farmer'); await h.wait(1500); console.log(JSON.stringify((await p.locator('button:visible').allInnerTexts()).slice(-5)))
  await load('b4'); await h.go('/farmer'); await h.wait(1500); await T(3500)
  await load('b7'); await h.go('/farmer/payments'); await h.step('inv', async () => { await h.click('Tomatoes, 37 kg'); await h.wait(700); await T(); console.log(await p.evaluate(() => location.hash)) })
  await load('b7'); await h.go('/farmer'); await h.wait(800); await h.step('t', async () => { console.log((await p.evaluate(() => document.body.innerText)).replace(/\n+/g, ' | ').slice(-1500)) })
}
if (W === 'misc2') {
  await p.evaluate(() => localStorage.clear()); await h.go('/buyer/order'); await h.step('how', async () => { await h.click('How we deliver'); await h.wait(500); await T(); await p.keyboard.press('Escape') })
  await h.go('/buyer/quality'); await h.step('edit', async () => { await p.locator('button[aria-label="Edit the checks for carrots"]').click(); await h.wait(500); await T(); await p.keyboard.press('Escape') })
  await h.go('/farmer/products'); await h.step('add', async () => { await h.click('Add a product'); await h.wait(700); await T(); console.log(await p.evaluate(() => location.hash)) })
  await h.go('/farmer/call'); await h.step('call', async () => { await h.click('Pick up'); await h.wait(1500); await T() })
  await h.go('/co-op/money'); await h.step('loan', async () => { await h.click('Borrow against a contract'); await h.wait(600); await T(1500) })
  await h.go('/centre/disputes'); await h.step('disp', async () => { await T(2500) })
}
if (W === 'misc3') {
  await load('a7'); await h.go('/buyer/orders/1054/track'); await h.step('here', async () => { await h.click('It’s here'); await h.wait(400); await T(1500); await p.locator('button:text-is("Not all"), button:has-text("Some")').first().click(); await h.wait(400); await T(1500) })
  await load('a9'); await h.go('/buyer/invoices'); await h.step('inv', async () => { await h.click('Order 1054'); await h.wait(600); await T(1500); console.log(await p.evaluate(() => location.hash)) })
  await load('a4'); await h.go('/buyer/orders/1054'); await h.step('msg', async () => { await T(3500) })
}
await h.done()
