import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/common/ui.jsx';

export default function NotFoundPage() {
  return <EmptyState icon={Compass} title="That page does not exist" action={<><Link to="/dashboard" className="btn btn-primary">Go to dashboard</Link><Link to="/map" className="btn btn-secondary">Open the map</Link></>}>Check the address, or use the menu to find what you need.</EmptyState>;
}
