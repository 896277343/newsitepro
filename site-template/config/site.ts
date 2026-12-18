export type SiteSettings = {
  brandName: string;
  legalName: string;
  domain: string;
  tagline: string;
  description: string;
  logoText: string;
  contact: {
    email: string;
    phone: string;
    address: string;
    hours: string;
  };
  socialLinks: string[];
  defaultLocale: string;
  publishedLocales: string[];
  customLocales?: Array<{ code: string; name: string; region: string; dir?: "ltr" | "rtl" }>;
  seo: {
    titleSuffix: string;
    defaultOgImage: string;
    brandGlossary: string[];
  };
  analytics: {
    ga4Id: string;
    googleAdsId: string;
    googleAdsConversionId: string;
    tawkToId: string;
  };
  inquiryEndpointUrl: string;
};

export const defaultSiteSettings: SiteSettings = {
  brandName: "KC Induction",
  legalName: "Zhengzhou Kechuang Electronics Co., Ltd.",
  domain: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  tagline: "Digital Induction Heating Systems",
  description:
    "Engineered industrial induction heating power supplies and automated systems from 0.1 to 1000 kHz, up to 2000 kW.",
  logoText: "KC INDUCTION",
  contact: {
    email: "sales@example.com",
    phone: "+86 139 3710 9134",
    address: "Building 21, Liandong International Enterprise Port, Zhengzhou, Henan, China",
    hours: "Monday - Friday: 9:00 AM - 6:00 PM (GMT+8)",
  },
  socialLinks: [],
  defaultLocale: "en",
  publishedLocales: ["en"],
  seo: {
    titleSuffix: "KC Induction",
    defaultOgImage: "/og-default.svg",
    brandGlossary: ["KC Induction", "KOTRON", "IGBT", "DSP", "PWHT"],
  },
  analytics: {
    ga4Id: "",
    googleAdsId: "",
    googleAdsConversionId: "",
    tawkToId: "",
  },
  inquiryEndpointUrl: process.env.INQUIRY_ENDPOINT_URL || "",
};
