export const PAGES = {
  start: ['/', '/sign-in/coop', '/sign-in/centre', '/sign-in/staff', '/sign-in/farmer', '/sign-in/buyer'],
  coop: ['/co-op', '/co-op/orders', '/co-op/orders/import', '/co-op/orders/1054', '/co-op/orders/1042', '/co-op/orders/1036', '/co-op/orders/1055', '/co-op/orders/1056', '/co-op/orders/1051', '/co-op/orders/1036/money', '/co-op/orders/1054/money', '/co-op/buyers', '/co-op/supply', '/co-op/supply/Potatoes', '/co-op/supply/short', '/co-op/harvests', '/co-op/money', '/co-op/loans', '/co-op/loans?new=1', '/co-op/people', '/co-op/lower-price', '/co-op/questions'],
  centre: ['/centre', '/centre/requests', '/centre/requests/1054', '/centre/requests/1042', '/centre/requests/1042/short', '/centre/requests/1051/share', '/centre/requests/1036', '/centre/trips', '/centre/chat', '/centre/calendar', '/centre/survey', '/centre/survey/Harish', '/centre/survey/Fatima', '/centre/planting', '/centre/planting?farm=Harish', '/centre/crops/harish', '/centre/crops/vijay', '/centre/stock', '/centre/quality', '/centre/rejections', '/centre/disputes'],
  staff: ['/staff', '/staff/check/1042/Suresh/Tomatoes', '/staff/add-farmer', '/staff/reject/1036', '/staff/photo/L1'],
  farmer: ['/farmer', '/farmer/products', '/farmer/products/Tomatoes', '/farmer/payments', '/farmer/call'],
  buyer: ['/buyer', '/buyer/order', '/buyer/cart', '/buyer/delivery', '/buyer/invoices', '/buyer/quality', '/buyer/orders/1054', '/buyer/orders/1054/track', '/buyer/placed/1054'],
}
export const ALL = Object.values(PAGES).flat()
export const S1 = 1
