import { Badge } from '../ui/Badge';

const KIND = { LOW_STOCK: ['amber', 'Stock'], ORDER: ['blue', 'Order'], RETURN: ['violet', 'Return'], SYSTEM: ['slate', 'System'] };

export function StatusBadgeInline({ kind }) {
  const [tone, label] = KIND[kind] || KIND.SYSTEM;
  return <Badge tone={tone} className="mr-1 align-middle">{label}</Badge>;
}
