export interface LoginChallenge {
  status: '2FA_REQUIRED' | '2FA_SETUP_REQUIRED';
  mfaToken: string;
  totpConfigured: boolean;
  expiresInSeconds: number;
}

export interface TwoFactorSetup {
  otpauthUri: string;
  qrCodeDataUrl: string;
  manualEntryKey: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  refreshExpiresInSeconds: number;
  recoveryCodes?: string[];
  recoveryCodesRemaining?: number;
}

/** Exactly one of them: the 6-digit app code or a single-use recovery code. */
export type SecondFactor = { code: string } | { recoveryCode: string };
