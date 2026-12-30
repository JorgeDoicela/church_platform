export type DonationChannelType = 'BankTransfer' | 'DigitalWallet' | 'ExternalLink' | 'InPerson';
export type BankAccountType = 'Savings' | 'Checking' | 'DigitalKey' | 'Other';

export interface DonationChannelVisibility {
  readonly showChannelType: boolean;
  readonly showPrimaryBadge: boolean;
  readonly showBankName: boolean;
  readonly showAccountType: boolean;
  readonly showCurrency: boolean;
}

export const DEFAULT_CHANNEL_VISIBILITY: DonationChannelVisibility = {
  showChannelType: false,
  showPrimaryBadge: false,
  showBankName: false,
  showAccountType: false,
  showCurrency: false
};

export interface DonationChannelAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly channelType: DonationChannelType;
  readonly title: string;
  readonly bankName: string;
  readonly accountType: BankAccountType;
  readonly accountNumber: string;
  readonly accountHolderName: string;
  readonly accountHolderDocument: string;
  readonly currencyCode: string;
  readonly qrImageUrl: string | null;
  readonly qrPreviewUrl?: string | null;
  readonly externalUrl: string | null;
  readonly instructions: string;
  readonly isPrimary: boolean;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly publicVisibility: DonationChannelVisibility;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface DonationFundAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly scriptureReference: string;
  readonly suggestedConcept: string;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface DonationFaqAdmin {
  readonly id: string;
  readonly ministryId: string;
  readonly question: string;
  readonly answer: string;
  readonly isActive: boolean;
  readonly displayOrder: number;
  readonly createdAtUtc: string;
  readonly updatedAtUtc: string | null;
}

export interface UpsertDonationChannelRequest {
  readonly channelType: DonationChannelType;
  readonly title: string;
  readonly bankName: string;
  readonly accountType: BankAccountType;
  readonly accountNumber: string;
  readonly accountHolderName: string;
  readonly accountHolderDocument: string;
  readonly currencyCode: string;
  readonly qrImageUrl: string | null;
  readonly qrPreviewUrl?: string | null;
  readonly externalUrl: string | null;
  readonly instructions: string;
  readonly isPrimary: boolean;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
  readonly publicVisibility: DonationChannelVisibility;
}

export interface UpsertDonationFundRequest {
  readonly name: string;
  readonly slug: string | null;
  readonly description: string;
  readonly scriptureReference: string;
  readonly suggestedConcept: string;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
}

export interface UpsertDonationFaqRequest {
  readonly question: string;
  readonly answer: string;
  readonly isActive: boolean;
  readonly displayOrder: number | null;
}

export interface UploadedQrImageResponse {
  readonly url: string;
  readonly fileName: string;
  readonly sizeBytes: number;
  readonly contentType: string;
}

export const CHANNEL_TYPE_OPTIONS: readonly { value: DonationChannelType; label: string }[] = [
  { value: 'BankTransfer', label: 'Transferencia Bancaria' },
  { value: 'DigitalWallet', label: 'Billetera Digital / QR' },
  { value: 'ExternalLink', label: 'Enlace Externo' },
  { value: 'InPerson', label: 'Presencial en el Templo' }
];

export const ACCOUNT_TYPE_OPTIONS: readonly { value: BankAccountType; label: string }[] = [
  { value: 'Savings', label: 'Cuenta de Ahorros' },
  { value: 'Checking', label: 'Cuenta Corriente' },
  { value: 'DigitalKey', label: 'Billetera Digital' },
  { value: 'Other', label: 'Otro' }
];
