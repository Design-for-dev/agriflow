import { lazy, Suspense } from 'react'
import { MotionConfig } from 'motion/react'
import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DemoBar } from '@/components/agri/demo'
import { ScrollTop } from '@/components/agri/shell'
import { useIsMobile } from '@/hooks/use-mobile'
import Landing from '@/screens/start/Landing'

const Presentation = lazy(() => import('@/presentation'))
const SignIn = lazy(() => import('@/screens/start/SignIn'))
const Coop = lazy(() => import('@/screens/coop'))
const CoopHome = lazy(() => import('@/screens/coop/Home'))
const CoopOrders = lazy(() => import('@/screens/coop/Orders'))
const CoopOrder = lazy(() => import('@/screens/coop/OrderPage'))
const OrderMoney = lazy(() => import('@/screens/coop/OrderMoney'))
const Buyers = lazy(() => import('@/screens/coop/Buyers'))
const Supply = lazy(() => import('@/screens/coop/Supply'))
const PlanCrop = lazy(() => import('@/screens/coop/Plan'))
const Shortfall = lazy(() => import('@/screens/coop/Shortfall'))
const Harvests = lazy(() => import('@/screens/coop/Harvests'))
const CoopMoney = lazy(() => import('@/screens/coop/Money'))
const Loans = lazy(() => import('@/screens/coop/Loans'))
const People = lazy(() => import('@/screens/coop/People'))
const LowPrice = lazy(() => import('@/screens/coop/LowPrice'))
const Questions = lazy(() => import('@/screens/coop/Questions'))

const Centre = lazy(() => import('@/screens/centre'))
const CentreHome = lazy(() => import('@/screens/centre/Home'))
const Requests = lazy(() => import('@/screens/centre/Requests'))
const Request = lazy(() => import('@/screens/centre/Request'))
const Shortage = lazy(() => import('@/screens/centre/Shortage'))
const Split = lazy(() => import('@/screens/centre/Split'))
const Trips = lazy(() => import('@/screens/centre/Trips'))

const CentreChat = lazy(() => import('@/screens/centre/Chat'))
const HarvestCalendar = lazy(() => import('@/screens/centre/Calendar'))
const Planting = lazy(() => import('@/screens/centre/Planting'))
const CropCheck = lazy(() => import('@/screens/centre/CropCheck'))
const Stock = lazy(() => import('@/screens/centre/Stock'))
const Checks = lazy(() => import('@/screens/centre/Quality'))
const Rejections = lazy(() => import('@/screens/centre/Rejections'))
const Disputes = lazy(() => import('@/screens/centre/Disputes'))

const AddFarmer = lazy(() => import('@/screens/staff/AddFarmer'))
const Staff = lazy(() => import('@/screens/staff'))
const StaffTrip = lazy(() => import('@/screens/staff/Trip'))
const StaffCheck = lazy(() => import('@/screens/staff/Check'))
const StaffPhoto = lazy(() => import('@/screens/staff/Check').then((m) => ({ default: m.StaffPhoto })))
const StaffReject = lazy(() => import('@/screens/staff/Reject'))

const Farmer = lazy(() => import('@/screens/farmer'))
const Chat = lazy(() => import('@/screens/farmer/Chat'))
const Products = lazy(() => import('@/screens/farmer/Products'))
const Payments = lazy(() => import('@/screens/farmer/Payments'))
const Call = lazy(() => import('@/screens/farmer/Call'))

const Buyer = lazy(() => import('@/screens/buyer'))
const BuyerHome = lazy(() => import('@/screens/buyer/Home'))
const Catalogue = lazy(() => import('@/screens/buyer/Catalogue'))
const Cart = lazy(() => import('@/screens/buyer/Cart'))
const Delivery = lazy(() => import('@/screens/buyer/Cart').then((m) => ({ default: m.Delivery })))
const Placed = lazy(() => import('@/screens/buyer/Order').then((m) => ({ default: m.Placed })))
const BuyerOrder = lazy(() => import('@/screens/buyer/Order'))
const Track = lazy(() => import('@/screens/buyer/Track'))
const Invoices = lazy(() => import('@/screens/buyer/Invoices'))
const Quality = lazy(() => import('@/screens/buyer/Rules'))

/** Messages stay clear of the buttons: corner on a laptop, top on a phone. */
const Toasts = () => <Toaster position={useIsMobile() ? 'top-center' : 'bottom-right'} />

export default function App() {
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
              <Route path="/co-op" element={<Coop />}><Route index element={<CoopHome />} /><Route path="orders" element={<CoopOrders />} /><Route path="orders/:id" element={<CoopOrder />} /><Route path="orders/:id/money" element={<OrderMoney />} /><Route path="buyers" element={<Buyers />} /><Route path="supply" element={<Supply />} /><Route path="supply/short" element={<Shortfall />} /><Route path="supply/:crop" element={<PlanCrop />} /><Route path="harvests" element={<Harvests />} /><Route path="money" element={<CoopMoney />} /><Route path="loans" element={<Loans />} /><Route path="people" element={<People />} /><Route path="lower-price" element={<LowPrice />} /><Route path="questions" element={<Questions />} /></Route>
              <Route path="/centre" element={<Centre />}><Route index element={<CentreHome />} /><Route path="requests" element={<Requests />} /><Route path="requests/:id" element={<Request />} /><Route path="requests/:id/short" element={<Shortage />} /><Route path="requests/:id/share" element={<Split />} /><Route path="trips" element={<Trips />} /><Route path="chat" element={<CentreChat />} /><Route path="calendar" element={<HarvestCalendar />} /><Route path="planting" element={<Planting />} /><Route path="crops/:k" element={<CropCheck />} /><Route path="stock" element={<Stock />} /><Route path="quality" element={<Checks />} /><Route path="rejections" element={<Rejections />} /><Route path="disputes" element={<Disputes />} /></Route>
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
