import { Banknote, CalendarRange, ClipboardList, Home as HomeIcon, Landmark, Sprout, Store, Users } from 'lucide-react'
import { RoleShell } from '@/components/agri/shell'
import { useApp } from '@/store/store'
import { coopNeeds, orderNeeds, supplyShort } from './needs'

export default function CoopShell() {
  const d = useApp()
  return <RoleShell role="coop" base="/co-op" person="Meera" place="Co-op manager" items={[
    { to: '/co-op', end: true, label: 'Overview', icon: HomeIcon, n: 0 },
    { to: '/co-op/orders', label: 'Orders', icon: ClipboardList, n: orderNeeds(d) },
    { to: '/co-op/buyers', label: 'Buyers', icon: Store },
    { to: '/co-op/supply', label: 'Plan supply', icon: Sprout, n: supplyShort(d).length },
    { to: '/co-op/harvests', label: 'Upcoming harvests', icon: CalendarRange },
    { to: '/co-op/money', label: 'Payments', icon: Banknote },
    { to: '/co-op/loans', label: 'Loans', icon: Landmark },
    { to: '/co-op/people', label: 'People', icon: Users },
  ]} />
}
export { coopNeeds }
