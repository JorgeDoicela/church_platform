export type DonationChannelType = 'BankTransfer' | 'DigitalWallet' | 'ExternalLink' | 'InPerson';

export type BankAccountType = 'Savings' | 'Checking' | 'DigitalKey' | 'Other';

export interface DonationChannelVisibility {
  readonly showChannelType: boolean;
  readonly showPrimaryBadge: boolean;
  readonly showBankName: boolean;
  readonly showAccountType: boolean;
  readonly showCurrency: boolean;
}

export interface PublicDonationChannel {
  readonly id: string;
  readonly channelType: DonationChannelType;
  readonly title: string;
  readonly bankName: string;
  readonly accountType: BankAccountType;
  readonly accountNumber: string;
  readonly accountHolderName: string;
  readonly accountHolderDocument: string;
  readonly currencyCode: string;
  readonly qrImageUrl: string | null;
  readonly externalUrl: string | null;
  readonly instructions: string;
  readonly isPrimary: boolean;
  readonly displayOrder: number;
  readonly publicVisibility?: DonationChannelVisibility;
}

export interface PublicDonationFund {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly scriptureReference: string;
  readonly suggestedConcept: string;
  readonly displayOrder: number;
}

export interface PublicDonationFaq {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly displayOrder: number;
}

export interface PublicDonationsOverview {
  readonly channels: readonly PublicDonationChannel[];
  readonly funds: readonly PublicDonationFund[];
  readonly faqs: readonly PublicDonationFaq[];
  readonly hasChannels: boolean;
  readonly requiresVerification: boolean;
  readonly turnstileSiteKey: string | null;
}

export interface RevealedDonationChannels {
  readonly channels: readonly PublicDonationChannel[];
}

export function getAccountTypeLabel(type: BankAccountType): string {
  switch (type) {
    case 'Savings':
      return 'Cuenta de Ahorros';
    case 'Checking':
      return 'Cuenta Corriente';
    case 'DigitalKey':
      return 'Billetera Digital';
    default:
      return 'Cuenta Oficial';
  }
}

export function getChannelTypeLabel(type: DonationChannelType): string {
  switch (type) {
    case 'BankTransfer':
      return 'Transferencia Bancaria';
    case 'DigitalWallet':
      return 'Billetera Digital';
    case 'ExternalLink':
      return 'Enlace Oficial';
    case 'InPerson':
      return 'Presencial en el Templo';
  }
}
