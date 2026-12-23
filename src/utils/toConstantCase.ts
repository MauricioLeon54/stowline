/** `appVersion` → `APP_VERSION`, `WalletCardStoreFields` → `WALLET_CARD_STORE_FIELDS`. */
export function toConstantCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .toUpperCase();
}
