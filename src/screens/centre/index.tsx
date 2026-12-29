import { CalendarRange, Camera, ClipboardList, Home as HomeIcon, MessageCircle, PackageOpen, Scale, Truck, Undo2 } from 'lucide-react'
import { RoleShell } from '@/components/agri/shell'
import { useApp } from '@/store/store'
import { toAsk } from '@/store/farms'
import { cropChecks, newRequests, openChats, openDisputes, openRejects, toCheck, tripsToApprove } from './needs'

export default function CentreShell() {
  const d = useApp()
  return <RoleShell role="centre" base="/centre" person="Farah" place="Mhasrul centre" items={[
    { to: '/centre', end: true, label: 'Overview', icon: HomeIcon },
    { to: '/centre/requests', label: 'Order requests', icon: ClipboardList, n: newRequests(d).length },
    { to: '/centre/chat', label: 'Farmer chat', icon: MessageCircle, n: openChats(d).length },
    { to: '/centre/calendar', label: 'Harvest calendar', icon: CalendarRange, n: toAsk(d).length || cropChecks(d).length },
    { to: '/centre/stock', label: 'Farm stock', icon: PackageOpen },
    { to: '/centre/trips', label: 'Trips', icon: Truck, n: tripsToApprove(d).length },
    { to: '/centre/quality', label: 'Quality checks', icon: Camera, n: toCheck(d).length },
    { to: '/centre/rejections', label: 'Rejections', icon: Undo2, n: openRejects(d).length },
    { to: '/centre/disputes', label: 'Disputes', icon: Scale, n: openDisputes(d).length },
  ]} />
}
