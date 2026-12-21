import { useAuth } from '../../context/AuthContext';
import { TicketListSection } from '../../components/tickets/TicketListSection';

export function TicketsPage() {
  const { user } = useAuth();

  const meta =
    user?.role === 'admin'
      ? { title: 'All Support Tickets', subtitle: 'Monitor, filter, assign, and export tickets across the organization.' }
      : user?.role === 'agent'
        ? { title: 'Assigned Tickets', subtitle: 'Manage your active support queue and meet SLA targets.' }
        : { title: 'My Support Tickets', subtitle: 'Track your submitted requests and communicate with support agents.' };

  return <TicketListSection title={meta.title} subtitle={meta.subtitle} />;
}
