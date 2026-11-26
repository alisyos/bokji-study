import { requirePageAdmin } from '@/lib/session';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePageAdmin();
  return children;
}
