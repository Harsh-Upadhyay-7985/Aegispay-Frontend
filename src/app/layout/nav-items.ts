import { IconName } from '../shared/components/icon/icon';
import { Role } from '../core/models/user.model';

export interface NavItem {
  label: string;
  route: string;
  icon: IconName;
  roles: Role[];
}

/** Shared by Sidebar and BottomNav so the two never drift. "Admin Controls"
 * from the design prototype is deliberately not reproduced here -- it never
 * led anywhere but /access-denied in the prototype (a demo of that page,
 * not a real feature); freeze/unfreeze already lives on the Lookup detail
 * view where the real ADMIN check actually applies. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', icon: 'home', roles: ['USER'] },
  { label: 'Send Money', route: '/send', icon: 'send', roles: ['USER'] },
  { label: 'Add Money', route: '/add-money', icon: 'plus', roles: ['USER'] },
  { label: 'Account Lookup', route: '/lookup', icon: 'search', roles: ['SUPPORT', 'ADMIN'] },
  { label: 'Onboard Customer', route: '/onboard', icon: 'plus', roles: ['SUPPORT', 'ADMIN'] },
  { label: 'Profile', route: '/profile', icon: 'user', roles: ['USER', 'SUPPORT', 'ADMIN'] },
];
