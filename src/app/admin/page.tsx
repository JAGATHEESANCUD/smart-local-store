import { redirect } from 'next/navigation';

/**
 * Admin panel has been removed by project policy.
 */
export default function AdminRemovedRedirect() {
  redirect('/');
}
