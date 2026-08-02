import { Routes } from '@angular/router';
import { LandingPage } from './features/landing/landing-page/landing-page';
import { LoginPage } from './features/auth/login-page/login-page';
import { SignupPage } from './features/auth/signup-page/signup-page';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  { path: '', component: LandingPage },
  { path: 'login', component: LoginPage },
  { path: 'signup', component: SignupPage },
  {
    path: 'session-expired',
    loadComponent: () =>
      import('./features/session/session-expired-page/session-expired-page').then(
        (m) => m.SessionExpiredPage,
      ),
  },
  {
    path: 'access-denied',
    loadComponent: () =>
      import('./features/session/access-denied-page/access-denied-page').then(
        (m) => m.AccessDeniedPage,
      ),
  },
  {
    path: '',
    loadComponent: () => import('./layout/components/app-shell/app-shell').then((m) => m.AppShell),
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        canActivate: [roleGuard(['USER'])],
        loadComponent: () =>
          import('./features/dashboard/dashboard-page/dashboard-page').then((m) => m.DashboardPage),
      },
      {
        path: 'accounts/new',
        canActivate: [roleGuard(['USER'])],
        loadComponent: () =>
          import('./features/accounts/add-account-page/add-account-page').then(
            (m) => m.AddAccountPage,
          ),
      },
      {
        path: 'accounts/:id',
        loadComponent: () =>
          import('./features/accounts/account-detail-page/account-detail-page').then(
            (m) => m.AccountDetailPage,
          ),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/transaction-history-page/transaction-history-page').then(
            (m) => m.TransactionHistoryPage,
          ),
      },
      {
        path: 'send',
        canActivate: [roleGuard(['USER'])],
        loadComponent: () =>
          import('./features/send-money/send-money-page/send-money-page').then(
            (m) => m.SendMoneyPage,
          ),
      },
      {
        path: 'add-money',
        canActivate: [roleGuard(['USER'])],
        loadComponent: () =>
          import('./features/add-money/add-money-page/add-money-page').then(
            (m) => m.AddMoneyPage,
          ),
      },
      {
        path: 'receipt/:txId',
        loadComponent: () =>
          import('./features/receipt/receipt-page/receipt-page').then((m) => m.ReceiptPage),
      },
      {
        path: 'lookup',
        canActivate: [roleGuard(['SUPPORT', 'ADMIN'])],
        loadComponent: () =>
          import('./features/lookup/lookup-page/lookup-page').then((m) => m.LookupPage),
      },
      {
        path: 'onboard',
        canActivate: [roleGuard(['SUPPORT', 'ADMIN'])],
        loadComponent: () =>
          import('./features/onboarding/onboard-page/onboard-page').then((m) => m.OnboardPage),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile-page/profile-page').then((m) => m.ProfilePage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
