export type ToastKind = 'success' | 'danger' | 'info';

export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}
