/** `APP_VERSION` → `appVersion`, or `AppVersion` with `isPascalCase`; any other name is returned as is. */
export function fromConstantCase(name: string, isPascalCase: boolean): string {
  if (!/^[A-Z][A-Z0-9_]*$/.test(name)) return name;
  const camel = name.toLowerCase().replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
  return isPascalCase ? camel.charAt(0).toUpperCase() + camel.slice(1) : camel;
}
