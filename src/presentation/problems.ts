import { BUYER_NAME } from '@/data/story'

/** The problems AgriFlow works on. "Solved" means a screen handles it, not that anyone has tested it. */
export type Status = 'solved' | 'later'
export type Side = 'farmer' | 'coop' | 'buyer'
export interface Problem {
  id: string; side: Side; face: string; name: string; role: string
  title: string; evidence: string; answer: string
  measure: string; dir: 'up' | 'down'; effect: string
  status: Status; missing?: string
}
const suresh = { side: 'farmer', face: 'Suresh', name: 'Suresh', role: 'Farmer' } as const
const lakshmi = { side: 'farmer', face: 'Lakshmi', name: 'Lakshmi', role: 'Farmer' } as const
const meera = { side: 'coop', face: 'Meera', name: 'Meera', role: 'Co-op manager' } as const
const farah = { side: 'coop', face: 'Farah', name: 'Farah', role: 'Centre manager' } as const
const amart = { side: 'buyer', face: BUYER_NAME, name: BUYER_NAME, role: 'Buyer, grocery chain' } as const

export const PROBLEMS: Problem[] = [
  { id: 'pf1', ...suresh, title: 'Weighing isn’t trusted', evidence: '41.7% and 57.5% of growers named it, in two studies.', answer: 'Weighed in front of the farmer, with a photo of the scale they confirm.', measure: 'Pickups with a weight question', dir: 'down', effect: 'Fewer disputes to handle, and farmers who keep supplying.', status: 'solved' },
  { id: 'pf2', ...suresh, title: 'Deductions aren’t explained', evidence: 'Some farmers reported Rs 730 to 737 paid for a Rs 770 box.', answer: 'Good kilos times the rate, and what was left out, with a photo.', measure: '“Why this amount?” calls per 100 payments', dir: 'down', effect: 'Less staff time, and more trust.', status: 'solved' },
  { id: 'pf3', ...suresh, title: 'Little market information', evidence: '77.5% of vegetable growers in one Gwalior study.', answer: 'The market rate sits next to the co-op’s rate.', measure: 'Farmers who say yes the first time', dir: 'up', effect: 'Supply is secured faster.', status: 'solved' },
  { id: 'pf4', ...suresh, title: 'Too little time to harvest', evidence: 'A third of one supermarket’s suppliers in Punjab said so.', answer: 'Asked a week before, and again two days before.', measure: 'Days of notice, and the amount delivered', dir: 'up', effect: 'Fewer shortages to fix.', status: 'solved' },
  { id: 'pf5', ...suresh, title: 'Rejection feels unfair', evidence: 'A third of another chain’s suppliers thought it was done on purpose.', answer: 'The buyer’s checks before harvest, then a photo and a reason.', measure: 'Rejections that farmers question', dir: 'down', effect: 'Better sorting before pickup. In one Punjab study, early rejections of about 20% to 25% fell to 3% to 4% as farmers learned the rules.', status: 'solved' },
  { id: 'pf6', ...suresh, title: 'No help after a rejection', evidence: 'We found no competitor that describes any.', answer: 'Keep it, or offer it at a lower price they see first.', measure: 'Failed kilos that still earn money', dir: 'up', effect: 'New second-quality sales, and less waste.', status: 'solved' },
  { id: 'pf7', ...lakshmi, title: 'Apps are hard to use', evidence: 'About 67% of farmers had access to a smartphone. 36% used one for e-NAM, the government’s online market.', answer: 'One chat with voice in three languages, or a phone call.', measure: 'Replies without help from staff', dir: 'up', effect: 'It costs less to support each farmer.', status: 'solved' },
  { id: 'pf8', ...suresh, title: 'Payment is late', evidence: '37.5% and 59.2% of growers, in two studies.', answer: 'A date on every invoice, and a message if it will be late.', measure: 'Payments made on the promised date', dir: 'up', effect: 'Farmers offer their crop to the co-op first.', status: 'solved', missing: 'It still takes about four days. BigBasket says it pays within 48 hours.' },
  { id: 'pf10', ...farah, side: 'farmer', title: 'Transport is costly', evidence: '49.2% and 45% of growers, in two studies.', answer: 'The van collects from the farm.', measure: 'Trips a farmer makes to sell', dir: 'down', effect: 'Fuller vans, and a lower cost for each kilo.', status: 'solved' },

  { id: 'pc1', ...meera, title: 'High sales hide a cash problem', evidence: 'Buyers pay in 7 to 45 days. Farmers want their money in days.', answer: 'Cash by date, and profit after every cost.', measure: 'Days of warning before a cash gap', dir: 'up', effect: 'Fewer rushed loans and late farmer payments.', status: 'solved' },
  { id: 'pc2', ...farah, title: 'Can’t see what farms grow', evidence: 'Producer companies often have little view of it.', answer: 'Every month, the centre asks each farm what is planted and when it will be ready.', measure: 'Orders delivered in full and on time', dir: 'up', effect: 'The co-op takes in what is really coming, and promises only what farms can give.', status: 'solved' },
  { id: 'pc3', ...farah, title: 'A farm falls short', evidence: 'Ninjacart, a large competitor, confirms again two days before.', answer: '10% extra, backup farms, and other centres.', measure: 'Shortages fixed before the buyer is affected', dir: 'up', effect: 'Saved orders. In our example, 30 kg at ₹32 is ₹960 of sales.', status: 'solved' },
  { id: 'pc4', ...meera, title: 'Rejected far from the farm', evidence: 'It usually ends in a price cut or a distress sale.', answer: 'Checked before loading, then listed at a lower price.', measure: 'Rejected kilos that are sold again', dir: 'up', effect: 'In our example, 8 kg cost ₹168. Listed at ₹18 a kilo, it could bring back up to ₹144.', status: 'solved' },
  { id: 'pc5', ...farah, title: 'Weight and quality disputes', evidence: 'App reviews mention missing and underweight items.', answer: 'All weights and photos on one page, with a deadline.', measure: 'Hours from question to decision', dir: 'down', effect: 'Less back and forth, and the undisputed part is paid on time.', status: 'solved' },
  { id: 'pc6', ...meera, title: 'Unclear who takes the loss', evidence: 'Today the middleman usually carries it.', answer: 'Once the co-op accepts the produce, any later loss is its own.', measure: 'Losses with a named cause and owner', dir: 'up', effect: 'The loss on each order is known, so it can be reduced.', status: 'solved' },
  { id: 'pc7', ...meera, title: 'Orders spread across tools', evidence: 'Stated in the brief.', answer: 'One page for each order. Old orders come in from Excel, and invoices go out to Tally.', measure: 'Places to look for one order', dir: 'down', effect: 'More orders with the same team.', status: 'solved' },
  { id: 'pc9', ...meera, title: 'Not enough cash to pay farmers', evidence: 'Buying half the maize of 500 members takes Rs 30 to 45 lakh.', answer: 'The gap by date, and a loan against a buyer’s contract.', measure: 'Orders accepted with a known cash gap', dir: 'down', effect: 'Less interest. In our example, covering ₹25,000 for a week costs about ₹86.', status: 'solved' },
  { id: 'pc11', side: 'coop', face: 'Arun', name: 'Arun', role: 'Collection staff', title: 'A late van or missed pickup', evidence: 'Our reasoning, and delivery complaints about a competitor.', answer: 'Staff report it once. The farmer, the centre and the buyer are told.', measure: 'People told before the planned time', dir: 'up', effect: 'Fewer wasted trips and lost loads.', status: 'solved' },

  { id: 'pb1', ...amart, title: 'Order cut after it is confirmed', evidence: 'One Ninjacart review: half the items cancelled 12 hours later.', answer: 'It is a request until the farms say yes. Then the stock is set aside.', measure: 'Confirmed orders that are cut later', dir: 'down', effect: 'Buyers stay, and order more.', status: 'solved' },
  { id: 'pb2', ...amart, title: 'Bad news comes too late', evidence: 'A repeated complaint in reviews of Hyperpure.', answer: 'Asked early, with ready choices.', measure: 'Days of warning before delivery', dir: 'up', effect: 'Part of the sale is kept, instead of all of it lost.', status: 'solved' },
  { id: 'pb3', ...amart, title: 'The stock shown isn’t real', evidence: 'About 18 of 48 low Hyperpure reviews.', answer: 'Only the next month, less what is already promised.', measure: 'Ordered items that can be supplied', dir: 'up', effect: 'Fewer cancellations and refunds.', status: 'solved' },
  { id: 'pb4', ...amart, title: 'Uneven quality', evidence: 'BigBasket rejects 5% to 15% of what farmers bring.', answer: 'The buyer sets the checks. The farm uses the same list.', measure: 'Kilos accepted on the first delivery', dir: 'up', effect: 'More is billed for each trip.', status: 'solved' },
  { id: 'pb6', ...amart, title: 'Weak support', evidence: 'About 17 of 48 low Hyperpure reviews.', answer: 'One conversation for everyone on the order. The buyer hears about each stage, and each problem, as it happens.', measure: 'Time to the first answer', dir: 'down', effect: 'Fewer lost accounts.', status: 'solved' },
  { id: 'pb9', ...amart, title: 'Buyers need credit', evidence: 'Local vendors may give restaurants up to 60 days.', answer: 'The buyer picks 14 or 30 days. The co-op borrows against the signed contract, so farmers don’t wait.', measure: 'Buyers who say the terms work for them', dir: 'up', effect: 'Larger buyers can order, and farmers are still paid within days.', status: 'solved' },
  { id: 'pb13', ...amart, title: 'Repeating a usual order', evidence: 'Common in competitors’ apps.', answer: 'Not designed yet.', measure: 'Time to place a usual order', dir: 'down', effect: 'More frequent orders.', status: 'later', missing: 'Left out so the first version could focus on keeping promises.' },
  { id: 'pb14', ...amart, title: 'Small restaurants and grocers', evidence: 'The brief names them.', answer: 'Not designed yet.', measure: 'Not set', dir: 'up', effect: 'A large next market.', status: 'later', missing: 'Chains and distributors come first. They order far enough ahead to give farmers a week’s notice.' },
]
export const P = Object.fromEntries(PROBLEMS.map((p) => [p.id, p])) as Record<string, Problem>
export const STATUS: Record<Status, string> = { solved: 'Solved on screen', later: 'Left for later' }

/** What growers named as a problem, from the ones AgriFlow works on. 120 growers in each study. */
export const GROWERS: { label: string; karnataka?: number; gwalior: number }[] = [
  { label: 'Little market information', gwalior: 77.5 },
  { label: 'Payment is late', karnataka: 37.5, gwalior: 59.2 },
  { label: 'Weighing isn’t trusted', karnataka: 41.7, gwalior: 57.5 },
  { label: 'Transport is costly', karnataka: 49.2, gwalior: 45 },
]
export const SOURCES: { t: string; url: string }[] = [
  { t: 'Tomato growers in Chikkaballapur, Karnataka (IJCMAS, 2020)', url: 'https://www.ijcmas.com/special/10/N.%20Rashmi,%20et%20al.pdf' },
  { t: 'Vegetable growers in Gwalior (IJPAB, 2017)', url: 'https://www.ijpab.com/articles/IJPAB-2017-5-1-1023-1029.pdf' },
  { t: 'Supermarket buying of vegetables in Punjab (Singla, Singh and Dhindsa)', url: 'https://punjab.global.ucsb.edu/sites/default/files/sitefiles/journals/volume21/no1/Singla_Singh_Dhindsa.pdf' },
  { t: 'e-NAM evaluation (CCS NIAM)', url: 'https://ccsniam.gov.in/img/Evaluation.pdf' },
  { t: 'Tomato box deductions in Palamaner (Deccan Chronicle)', url: 'https://www.deccanchronicle.com/news/palamaner-tomato-farmers-face-losses-due-to-trader-malpractices-1812744' },
  { t: 'Market access for producer companies (Samunnati and MicroSave, 2020)', url: 'https://www.microsave.net/wp-content/uploads/2020/09/200828-Samunnati-and-MicroSave-Consulting-Report-on-Enhancing-Market-Access-for-FPOs.pdf' },
  { t: 'How BigBasket affects farmers (CDC Group, 2019)', url: 'https://assets.cdcgroup.com/wp-content/uploads/2019/09/03081953/How-does-an-online-supermarket-in-India-impact-farmers.pdf' },
  { t: 'BigBasket on paying within 48 hours (company announcement, 2025)', url: 'https://www.passionateinmarketing.com/bigbasket-reaches-milestone-of-50000-registered-farmers-in-its-direct-sourcing-network/' },
  { t: 'Inside Zomato’s Hyperpure (Inc42, 2021)', url: 'https://inc42.com/features/inside-zomatos-hyperpure-the-battle-to-control-indias-54-bn-restaurant-economy/' },
  { t: 'Hyperpure reviews (App Store)', url: 'https://apps.apple.com/in/app/hyperpure/id1203646221' },
  { t: 'Ninjacart reviews (Google Play)', url: 'https://play.google.com/store/apps/details?id=com.nc.direct&hl=en_IN&gl=IN' },
]
