export type LegacyRedirect = {
  source: string;
  destination: string;
  permanent: boolean;
};

// Keep empty for brand-new sites. Only add 301 rules when migrating an existing domain.
export const legacyRedirects: LegacyRedirect[] = [];
