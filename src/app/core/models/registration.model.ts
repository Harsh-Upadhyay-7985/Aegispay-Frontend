export interface InitiateRegistrationRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
}

export interface CompleteRegistrationRequest {
  email: string;
  otp: string;
  password: string;
  confirmPassword: string;
}

export interface RegistrationAckResponse {
  message: string;
}

/** Same {status, reason, attemptsRemaining} shape as transaction-service's
 * OtpResponse -- registration-service's /complete and /resend deliberately
 * mirror it so the frontend's OTP error-handling code can be reused as-is. */
export type { OtpResponse as RegistrationOtpResponse } from './transaction.model';
