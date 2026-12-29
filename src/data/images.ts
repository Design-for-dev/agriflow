import { BUYER_NAME } from './story'

/** Every picture in the app. All are Unsplash photos, loaded by URL. */
const u = (id: string) => (w: number, h = w) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=75&auto=format`

export const CROP_PHOTO: Record<string, (w: number, h?: number) => string> = {
  Tomatoes: u('1582284540020-8acbe03f4924'),
  Onions: u('1618512496248-a07fe83aa8cb'),
  Potatoes: u('1590165482129-1b8b27698780'),
  Cauliflower: u('1566842600175-97dca489844f'),
  Carrots: u('1590868309235-ea34bed7bd7f'),
  'Green chillies': u('1576763595295-c0371a32af78'),
  Cabbage: u('1594282486552-05b4d80fbb9f'),
  Beans: u('1574963835594-61eede2070dc'),
  Okra: u('1558408525-1092038389ae'),
  Watermelon: u('1708982553355-794739c6693e'),
  Cucumber: u('1449300079323-02e209d9d3a6'),
  Mangoes: u('1519096845289-95806ee03a1a'),
}

export const PHOTO = {
  crates: u('1780401573423-8ed2d8e469d8'),
  crates2: u('1573638733072-3fb6bf850eb1'),
  scale: u('1588315028888-0e1da9fa090f'),
  van: u('1641199788912-9a7385a35c82'),
  vanOpen: u('1558803116-b443d28fa878'),
  shelves: u('1542838132-92c53300491e'),
  shelves2: u('1607349913338-fca6f7fc42d0'),
  fields: u('1776687300225-a9f112122d17'),
  rows: u('1788122137594-f1c1cfda2a74'),
  rows2: u('1522184074623-e772ae8ec940'),
  watering: u('1646801698390-6105b4bb98f1'),
  plot: u('1646801696611-6fc407471380'),
  green: u('1621872320697-102b596ef87c'),
  vine: u('1592841200221-a6898f307baa'),
  tomato: u('1607305387299-a3d9611cd469'),
  cauliflowerClose: u('1613743983303-b3e89f8a2b80'),
}

export const FACE: Record<string, (w: number, h?: number) => string> = {
  [BUYER_NAME]: PHOTO.shelves,
  Suresh: u('1773235767308-fd0ce35e6dfc'),
  Lakshmi: u('1609848350757-252557c83136'),
  Harish: u('1705866000578-b3539e588f46'),
  Anita: u('1709638556089-2f11806fce42'),
  Mohan: u('1596604820148-da737958af16'),
  Joseph: u('1667382136327-5f78dc5cf835'),
  Salma: u('1742632987038-0955860236a1'),
  Deepa: u('1724301964759-374723c8ee7d'),
  Kiran: u('1781106784036-8c6a4842a37d'),
  Arun: u('1663560454891-9bdbdaaed84d'),
  Meera: u('1679138118375-47f78db3761d'),
  Farah: u('1656236607879-cd489955e17b'),
  Nisha: u('1590650153855-d9e808231d41'),
}
