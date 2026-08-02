export type Role = 'USER' | 'SUPPORT' | 'ADMIN';

export interface AppUser {
  sub: string;
  name: string;
  email: string;
  roles: Role[];
}

export function primaryRole(roles: Role[]): Role | null {
  if (roles.includes('ADMIN')) return 'ADMIN';
  if (roles.includes('SUPPORT')) return 'SUPPORT';
  if (roles.includes('USER')) return 'USER';
  return null;
}

export function roleLabel(role: Role | null): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrator';
    case 'SUPPORT':
      return 'Support Agent';
    case 'USER':
      return 'Customer';
    default:
      return '';
  }
}
