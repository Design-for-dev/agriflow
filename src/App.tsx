import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { MotionConfig } from 'motion/react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DemoBar } from '@/components/agri/demo'
import { ScrollTop } from '@/components/agri/shell'
import { useIsMobile } from '@/hooks/use-mobile'
import Landing from '@/screens/start/Landing'

type Load = () => Promise<{ default: ComponentType }>
const EARLY: (() => Promise<unknown>)[] = []
/** A page that loads by itself, or quietly beforehand. A page that is already here opens at once, with no empty screen in between. */
function page(load: Load) {
  let here: { default: ComponentType } | undefined
  const get = () => load().then((m) => (here = m))
  EARLY.push(get)
  return lazy(() => (here ? ({ then: (ok: (m: unknown) => void) => ok(here) } as unknown as ReturnType<Load>) : get()))
}
/** Once the first page is up, bring in the others. */
function useEarlyPages() {
  useEffect(() => { const id = setTimeout(() => EARLY.forEach((f) => void f().catch(() => {})), 600); return () => clearTimeout(id) }, [])
}

const Presentation = page(() => import('@/presentation'))
const SignIn = page(() => import('@/screens/start/SignIn'))
const Coop = page(() => import('@/screens/coop'))
const CoopHome = page(() => import('@/screens/coop/Home'))
const Import = page(() => import('@/screens/coop/Import'))
const Survey = page(() => import('@/screens/centre/Survey'))
const SurveyFarm = page(() => import('@/screens/centre/SurveyFarm'))
const CoopOrders = page(() => import('@/screens/coop/Orders'))
const CoopOrder = page(() => import('@/screens/coop/OrderPage'))
const OrderMoney = page(() => import('@/screens/coop/OrderMoney'))
const Buyers = page(() => import('@/screens/coop/Buyers'))
const Supply = page(() => import('@/screens/coop/Supply'))
const PlanCrop = page(() => import('@/screens/coop/Plan'))
const Shortfall = page(() => import('@/screens/coop/Shortfall'))
const Harvests = page(() => import('@/screens/coop/Harvests'))
const CoopMoney = page(() => import('@/screens/coop/Money'))
const Loans = page(() => import('@/screens/coop/Loans'))
const People = page(() => import('@/screens/coop/People'))
const LowPrice = page(() => import('@/screens/coop/LowPrice'))
const Questions = page(() => import('@/screens/coop/Questions'))

const Centre = page(() => import('@/screens/centre'))
const CentreHome = page(() => import('@/screens/centre/Home'))
const Requests = page(() => import('@/screens/centre/Requests'))
const Request = page(() => import('@/screens/centre/Request'))
const Shortage = page(() => import('@/screens/centre/Shortage'))
const Split = page(() => import('@/screens/centre/Split'))
const Trips = page(() => import('@/screens/centre/Trips'))

const CentreChat = page(() => import('@/screens/centre/Chat'))
const HarvestCalendar = page(() => import('@/screens/centre/Calendar'))
const Planting = page(() => import('@/screens/centre/Planting'))
const CropCheck = page(() => import('@/screens/centre/CropCheck'))
const Stock = page(() => import('@/screens/centre/Stock'))
const Checks = page(() => import('@/screens/centre/Quality'))
const Rejections = page(() => import('@/screens/centre/Rejections'))
const Disputes = page(() => import('@/screens/centre/Disputes'))

const AddFarmer = page(() => import('@/screens/staff/AddFarmer'))
const Staff = page(() => import('@/screens/staff'))
const StaffTrip = page(() => import('@/screens/staff/Trip'))
const StaffCheck = page(() => import('@/screens/staff/Check'))
const StaffPhoto = page(() => import('@/screens/staff/Check').then((m) => ({ default: m.StaffPhoto })))
const StaffReject = page(() => import('@/screens/staff/Reject'))

const Farmer = page(() => import('@/screens/farmer'))
const Chat = page(() => import('@/screens/farmer/Chat'))
const Products = page(() => import('@/screens/farmer/Products'))
const Payments = page(() => import('@/screens/farmer/Payments'))
const Call = page(() => import('@/screens/farmer/Call'))

const Buyer = page(() => import('@/screens/buyer'))
const BuyerHome = page(() => import('@/screens/buyer/Home'))
const Catalogue = page(() => import('@/screens/buyer/Catalogue'))
const Cart = page(() => import('@/screens/buyer/Cart'))
const Delivery = page(() => import('@/screens/buyer/Cart').then((m) => ({ default: m.Delivery })))
const Placed = page(() => import('@/screens/buyer/Order').then((m) => ({ default: m.Placed })))
const BuyerOrder = page(() => import('@/screens/buyer/Order'))
const Track = page(() => import('@/screens/buyer/Track'))
const Invoices = page(() => import('@/screens/buyer/Invoices'))
const Quality = page(() => import('@/screens/buyer/Rules'))

/** Messages stay clear of the buttons: corner on a laptop, top on a phone. */
const Toasts = () => <Toaster position={useIsMobile() ? 'top-center' : 'bottom-right'} />

export default function App() {
  useEarlyPages()
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <HashRouter>
          <ScrollTop />
          <DemoBar />
          <Suspense fallback={<div className="min-h-[60vh]" />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/presentation" element={<Presentation />} />
              <Route path="/sign-in/:role" element={<SignIn />} />
              <Route path="/co-op" element={<Coop />}><Route index element={<CoopHome />} /><Route path="orders" element={<CoopOrders />} /><Route path="orders/import" element={<Import />} /><Route path="orders/:id" element={<CoopOrder />} /><Route path="orders/:id/money" element={<OrderMoney />} /><Route path="buyers" element={<Buyers />} /><Route path="supply" element={<Supply />} /><Route path="supply/short" element={<Shortfall />} /><Route path="supply/:crop" element={<PlanCrop />} /><Route path="harvests" element={<Harvests />} /><Route path="money" element={<CoopMoney />} /><Route path="loans" element={<Loans />} /><Route path="people" element={<People />} /><Route path="lower-price" element={<LowPrice />} /><Route path="questions" element={<Questions />} /></Route>
              <Route path="/centre" element={<Centre />}><Route index element={<CentreHome />} /><Route path="requests" element={<Requests />} /><Route path="requests/:id" element={<Request />} /><Route path="requests/:id/short" element={<Shortage />} /><Route path="requests/:id/share" element={<Split />} /><Route path="trips" element={<Trips />} /><Route path="chat" element={<CentreChat />} /><Route path="calendar" element={<HarvestCalendar />} /><Route path="survey" element={<Survey />} /><Route path="survey/:farm" element={<SurveyFarm />} /><Route path="planting" element={<Planting />} /><Route path="crops/:k" element={<CropCheck />} /><Route path="stock" element={<Stock />} /><Route path="quality" element={<Checks />} /><Route path="rejections" element={<Rejections />} /><Route path="disputes" element={<Disputes />} /></Route>
              <Route path="/staff" element={<Staff />}><Route index element={<StaffTrip />} /><Route path="check/:order/:farm/:crop" element={<StaffCheck />} /><Route path="photo/:load" element={<StaffPhoto />} /><Route path="reject/:order" element={<StaffReject />} /><Route path="add-farmer" element={<AddFarmer />} /></Route>
              <Route path="/farmer/call" element={<Call />} />
              <Route path="/farmer" element={<Farmer />}><Route index element={<Chat />} /><Route path="products" element={<Products />} /><Route path="products/:crop" element={<Products />} /><Route path="payments" element={<Payments />} /></Route>
              <Route path="/buyer" element={<Buyer />}><Route index element={<BuyerHome />} /><Route path="order" element={<Catalogue />} /><Route path="cart" element={<Cart />} /><Route path="delivery" element={<Delivery />} /><Route path="placed/:id" element={<Placed />} /><Route path="orders/:id" element={<BuyerOrder />} /><Route path="orders/:id/track" element={<Track />} /><Route path="invoices" element={<Invoices />} /><Route path="quality" element={<Quality />} /></Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <Toasts />
        </HashRouter>
      </TooltipProvider>
    </MotionConfig>
  )
}
