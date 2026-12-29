import raw from './farmer.json'
import type { Crop } from './story'
import { asDate } from '@/lib/format'

/** Farmer wording in English, Marathi and Hindi. Marathi and Hindi still need a check by a native speaker. */
export type Tri = [string, string, string]
type Reply = [string, string, string, string, string | null, string]
const J = raw as unknown as {
  T: Record<string, Tri>; N: Record<string, [string, Reply[], { lo: number; hi: number; at: number; m?: number } | null]>
  X: Record<string, Tri>; QS: [string, string, string, string][]; MO: Record<string, Tri>; FM: Tri[]
  TS: Record<string, unknown[][]>; CALL: Record<string, Tri>; CX: Record<string, Tri>
}

const CHANGE: Reply = ['undo', 'Change', 'बदला', 'बदलें', '', 'plain']
const OK: Reply = ['tick', 'OK', 'चालेल', 'ठीक है', '', 'yes']

/** Messages added for high fidelity. Every number is filled in from the shared store. */
const MORE_T: Record<string, Tri> = {
  pho0: ['Here are the photos. We weighed {w} kg, and all of it is good. You get ₹{a}. Is this right?', 'हे फोटो पाहा. वजन {w} किलो झाले आणि सगळे चांगले आहेत. तुम्हाला ₹{a} मिळतील. हे बरोबर आहे का?', 'ये फ़ोटो देखें। तौल {w} किलो हुई और सब अच्छे हैं। आपको ₹{a} मिलेंगे। क्या यह सही है?'],
  tom9: ['The time has changed. Arun will come tomorrow, Thursday, at half past 9 in the morning. Keep {kg} kg of tomatoes ready.', 'वेळ बदलली आहे. अरुण उद्या, गुरुवारी सकाळी साडेनऊ वाजता येतील. {kg} किलो टोमॅटो तयार ठेवा.', 'समय बदल गया है। अरुण कल, गुरुवार सुबह साढ़े नौ बजे आएँगे। {kg} किलो टमाटर तैयार रखें।'],
  tom9b: ['Pickup is tomorrow, Thursday, at half past 9 in the morning. Arun will come in a white van. Keep {kg} kg of tomatoes ready.', 'गाडी उद्या, गुरुवारी सकाळी साडेनऊ वाजता येईल. अरुण पांढऱ्या गाडीतून येतील. {kg} किलो टोमॅटो तयार ठेवा.', 'गाड़ी कल, गुरुवार सुबह साढ़े नौ बजे आएगी। सफ़ेद गाड़ी में अरुण होंगे। {kg} किलो टमाटर तैयार रखें।'],
  ok9: ['Good. See you tomorrow at half past 9.', 'छान. उद्या साडेनऊ वाजता भेटू.', 'अच्छा। कल साढ़े नौ बजे मिलते हैं।'],
  vl: ['The van is {m} minutes late today. Arun is on the way.', 'गाडीला आज {m} मिनिटे उशीर होत आहे. अरुण वाटेत आहेत.', 'गाड़ी आज {m} मिनट देर से आएगी। अरुण रास्ते में हैं।'],
  vb: ['The van has broken down. Another van will come at about {t}. You do not need to do anything.', 'गाडी बंद पडली आहे. दुसरी गाडी साधारण {t} वाजता येईल. तुम्हाला काही करायची गरज नाही.', 'गाड़ी खराब हो गई है। दूसरी गाड़ी लगभग {t} बजे आएगी। आपको कुछ करने की ज़रूरत नहीं है।'],
  g_ask: ['Hello Suresh. We need {kg} kg of {crop} by {day}, 7 in the morning. We pay ₹{p} for each kg. The market rate today is ₹{m}. Can you give all {kg} kg, or less?', 'नमस्कार सुरेश. {day} सकाळी 7 वाजेपर्यंत {kg} किलो {crop} हवे आहेत. एका किलोला ₹{p} मिळतील. आजचा बाजारभाव ₹{m} आहे. तुम्ही पूर्ण {kg} किलो देऊ शकता, की कमी?', 'नमस्ते सुरेश। {day} सुबह 7 बजे तक {kg} किलो {crop} चाहिए। एक किलो के ₹{p} मिलेंगे। आज मंडी का भाव ₹{m} है। क्या पूरे {kg} किलो मिल सकते हैं, या कम?'],
  g_amt: ['How much can you give? Press minus or plus.', 'तुम्ही किती देऊ शकता? वजा किंवा अधिक दाबा.', 'कितना दे सकते हैं? घटाएँ या बढ़ाएँ।'],
  g_done: ['Thank you. You can give {kg} kg of {crop}, at ₹{p} for each kg. That is ₹{a}. We will tell you two days before, when it is time to harvest.', 'धन्यवाद. तुम्ही {kg} किलो {crop} देऊ शकता, एका किलोला ₹{p}. एकूण ₹{a}. काढणीच्या दोन दिवस आधी आम्ही सांगू.', 'धन्यवाद। आप {kg} किलो {crop} दे सकते हैं, एक किलो के ₹{p}। कुल ₹{a}। कटाई से दो दिन पहले बताया जाएगा।'],
  g_no: ['No problem. We will ask another farm.', 'काही हरकत नाही. आम्ही दुसऱ्या शेतकऱ्याला विचारू.', 'कोई बात नहीं। हम दूसरे किसान से पूछेंगे।'],
  g_pho: ['We weighed {w} kg of {crop}, and {g} kg is good. You get ₹{a}. It should reach your bank around {day}. Is this right?', '{crop}: वजन {w} किलो झाले, {g} किलो चांगले आहेत. तुम्हाला ₹{a} मिळतील. पैसे साधारण {day} बँकेत येतील. हे बरोबर आहे का?', '{crop}: तौल {w} किलो हुई, {g} किलो अच्छे हैं। आपको ₹{a} मिलेंगे। पैसे लगभग {day} बैंक में आएँगे। क्या यह सही है?'],
  g_ok: ['Thank you. We will tell you when the money arrives.', 'धन्यवाद. पैसे आले की इथे सांगू.', 'धन्यवाद। पैसे आते ही यहाँ बताया जाएगा।'],
  g_paid: ['₹{a} has reached your bank today, for {g} kg of {crop}.', '{g} किलो {crop} चे ₹{a} आज तुमच्या बँकेत आले आहेत.', '{g} किलो {crop} के ₹{a} आज आपके बैंक में आ गए हैं।'],
  q_vanx: ['The van comes on {day}, at 7 in the morning. Arun will be in it.', 'गाडी {day} सकाळी 7 वाजता येईल. गाडीत अरुण असतील.', 'गाड़ी {day} सुबह 7 बजे आएगी। गाड़ी में अरुण होंगे।'],
  q_van9: ['The van comes on Thursday, 14 January, at half past 9 in the morning. Arun will be in it.', 'गाडी गुरुवारी, 14 जानेवारीला सकाळी साडेनऊ वाजता येईल. गाडीत अरुण असतील.', 'गाड़ी गुरुवार, 14 जनवरी को सुबह साढ़े नौ बजे आएगी। गाड़ी में अरुण होंगे।'],
  q_vanno: ['No pickup is planned for you right now. We will tell you here when a buyer needs your crop.', 'सध्या तुमच्याकडे गाडी येणार नाही. ग्राहकाला माल हवा असेल तेव्हा इथे सांगू.', 'अभी आपके यहाँ गाड़ी नहीं आनी है। जब ग्राहक को ज़रूरत होगी, यहाँ बताया जाएगा।'],
  weighed: ['Farah looked at the photos and the scale again. The weight stays {g} kg, and you get ₹{a}. Reason: {why}', 'फराह यांनी फोटो आणि काटा पुन्हा पाहिला. वजन {g} किलोच राहील, आणि तुम्हाला ₹{a} मिळतील. कारण: {why}', 'केंद्र ने फ़ोटो और काँटा फिर देखा। वज़न {g} किलो ही रहेगा, और आपको ₹{a} मिलेंगे। कारण: {why}'],
}
const MORE_N: typeof J.N = {
  pho0: ['pho', [['tick', 'Right', 'बरोबर', 'सही', 'bill', 'yes'], ['cross', 'Wrong', 'चूक', 'गलत', 'bad', 'no']], null],
  tom9: ['van', [[...OK.slice(0, 4), 'ok9', 'yes'] as Reply, ['phone', 'Call me', 'मला फोन करा', 'मुझे फ़ोन करें', 'ring3', 'plain']], null],
  tom9b: ['van', [[...OK.slice(0, 4), 'ok9', 'yes'] as Reply, ['phone', 'Call me', 'मला फोन करा', 'मुझे फ़ोन करें', 'ring3', 'plain']], null],
  ok9: ['', [], null], vl: ['', [], null], vb: ['', [], null],
  g_ask: ['g_need', [['tick', 'Yes', 'हो', 'हाँ', 'g_done', 'yes'], ['scale', 'Less', 'कमी', 'कम', 'g_amt', 'plain'], ['cross', 'No', 'नाही', 'नहीं', 'g_no', 'no']], null],
  g_amt: ['', [['tick', '{kg} kg', '{kg} किलो', '{kg} किलो', 'g_done', 'yes']], { lo: 5, hi: 39, at: 30, m: 1 }],
  g_done: ['', [[...CHANGE.slice(0, 4), 'g_ask', 'plain'] as Reply], null], g_no: ['', [[...CHANGE.slice(0, 4), 'g_ask', 'plain'] as Reply], null],
  g_pho: ['g_pho', [['tick', 'Right', 'बरोबर', 'सही', 'g_ok', 'yes'], ['cross', 'Wrong', 'चूक', 'गलत', 'voiceP', 'no']], null],
  g_ok: ['', [], null], g_paid: ['g_paid', [], null], weighed: ['', [], null], q_vanx: ['', [], null], q_van9: ['', [], null], q_vanno: ['', [], null],
}
export const FT: Record<string, Tri> = { ...J.T, ...MORE_T }
export const FN = { ...J.N, ...MORE_N }
export const FX = J.X
export const QS = J.QS
export const CALL = J.CALL
export const CX = J.CX
export const MONTHS = J.MO
export const MONTHS_LONG = J.FM
export const CROP_STEPS = J.TS

const WEEKDAYS: Tri[] = [['Sunday', 'रविवारी', 'रविवार'], ['Monday', 'सोमवारी', 'सोमवार'], ['Tuesday', 'मंगळवारी', 'मंगलवार'], ['Wednesday', 'बुधवारी', 'बुधवार'], ['Thursday', 'गुरुवारी', 'गुरुवार'], ['Friday', 'शुक्रवारी', 'शुक्रवार'], ['Saturday', 'शनिवारी', 'शनिवार']]
const MONTH3: Tri[] = [['January', 'जानेवारी', 'जनवरी'], ['February', 'फेब्रुवारी', 'फ़रवरी'], ['March', 'मार्च', 'मार्च']]
export const locDay = (d: number, l: number) => { const t = asDate(d); return `${WEEKDAYS[t.getDay()][l]}${l ? ',' : ''} ${t.getDate()} ${MONTH3[t.getMonth()][l]}` }
export const locShort = (d: number, l: number) => { const t = asDate(d); return `${t.getDate()} ${MONTHS[String(t.getMonth() + 1)][l]}` }
export const FCROP: Partial<Record<Crop, Tri>> = {
  Tomatoes: J.X.tom, Onions: J.X.onion, Carrots: J.X.carrot, Okra: J.X.okra, Beans: J.X.beans,
  Potatoes: ['Potatoes', 'बटाटे', 'आलू'], Cauliflower: ['Cauliflower', 'फुलकोबी', 'फूलगोभी'], Cabbage: ['Cabbage', 'कोबी', 'पत्तागोभी'], 'Green chillies': ['Green chillies', 'हिरवी मिरची', 'हरी मिर्च'],
}
export const say = (n: string, l: number, v: Record<string, string | number>) => {
  const vars: Record<string, string | number> = { ...v }
  if (typeof v.crop === 'string') { const c = FCROP[v.crop as Crop]?.[l] ?? v.crop; vars.crop = l === 0 ? c.toLowerCase() : c }
  if (typeof v.day === 'number') vars.day = locDay(v.day, l)
  if (typeof vars.kg === 'number') vars.rest = Number(v.ask ?? 40) - vars.kg
  return fillIn(FT[n]?.[l] ?? '', vars)
}
export const fillIn = (t: string, v: Record<string, string | number>) => t.replace(/₹\{amt\}/g, () => '₹' + Number(v.amt ?? Number(v.kg ?? 0) * 22).toLocaleString('en-IN')).replace(/\{(\w+)\}/g, (_, k) => { const x = v[k]; return x === undefined ? '' : typeof x === 'number' ? x.toLocaleString('en-IN') : String(x) })
