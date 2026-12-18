export type SiteProfile = {
  id: string;
  name: string;
  domain: string;
  apiKey: string;
  lastChecked?: string;
  lastStatus?: string;
};

export type ArticleLocaleContent = {
  title: string;
  excerpt: string;
  contentHtml: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type ArticleRecord = {
  slug: string;
  status: "draft" | "published";
  category: string;
  tags: string[];
  coverImage: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  locales: Record<string, ArticleLocaleContent>;
};

export type CustomLocaleItem = {
  code: string;
  name: string;
  region: string;
  dir?: "ltr" | "rtl";
};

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
  customLocales?: CustomLocaleItem[];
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

export type AiWriterConfig = {
  providerType: "openai-compatible" | "fastgpt";
  apiUrl: string;
  apiKey: string;
  model: string;
  knowledgeBaseUrl: string;
  rolePrompt: string;
  temperature: number;
};

export type TranslationAiConfig = {
  apiUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
  glossary: string;
};

export type AutoPublishJob = {
  id: string;
  siteId: string;
  name: string;
  enabled: boolean;
  intervalMinutes: number;
  publishStatus: "draft" | "published";
  category: string;
  autoTranslate: boolean;
  topics: string[];
  lastRunAt?: string;
  lastResult?: string;
};

export type PublishLog = {
  id: string;
  time: string;
  siteName: string;
  action: string;
  success: boolean;
  detail: string;
};

export type StudioState = {
  sites: SiteProfile[];
  activeSiteId: string;
  aiWriter: AiWriterConfig;
  translationAi: TranslationAiConfig;
  jobs: AutoPublishJob[];
  logs: PublishLog[];
};

export const ALL_LOCALES: CustomLocaleItem[] = [
  { code: "en", name: "English (英文)", region: "Global", dir: "ltr" },
  { code: "de", name: "Deutsch (德语)", region: "Germany", dir: "ltr" },
  { code: "es", name: "Español (西语)", region: "Spain / LATAM", dir: "ltr" },
  { code: "ru", name: "Русский (俄语)", region: "Russia / CIS", dir: "ltr" },
  { code: "ko", name: "한국어 (韩语)", region: "South Korea", dir: "ltr" },
  { code: "ar", name: "العربية (阿语)", region: "Middle East", dir: "rtl" },
  { code: "fr", name: "Français (法语)", region: "France", dir: "ltr" },
  { code: "ja", name: "日本語 (日语)", region: "Japan", dir: "ltr" },
  { code: "pt", name: "Português (葡语)", region: "Brazil / Portugal", dir: "ltr" },
  { code: "it", name: "Italiano (意语)", region: "Italy", dir: "ltr" },
  { code: "tr", name: "Türkçe (土耳其语)", region: "Turkey", dir: "ltr" },
  { code: "vi", name: "Tiếng Việt (越南语)", region: "Vietnam", dir: "ltr" },
  { code: "th", name: "ไทย (泰语)", region: "Thailand", dir: "ltr" },
  { code: "id", name: "Bahasa Indonesia (印尼语)", region: "Indonesia", dir: "ltr" },
  { code: "pl", name: "Polski (波兰语)", region: "Poland", dir: "ltr" },
  { code: "nl", name: "Nederlands (荷兰语)", region: "Netherlands", dir: "ltr" },
];

export const DEFAULT_STUDIO_STATE: StudioState = {
  sites: [
    {
      id: "local-demo",
      name: "本地模板测试站",
      domain: "http://localhost:3000",
      apiKey: "dev-local-cms-secret-key-1234567890",
    },
  ],
  activeSiteId: "local-demo",
  aiWriter: {
    providerType: "fastgpt",
    apiUrl: "https://api.fastgpt.in/api/v1/chat/completions",
    apiKey: "",
    model: "gpt-4o-mini",
    knowledgeBaseUrl: "",
    rolePrompt:
      "You are a senior industrial B2B SEO technical writer. Write clear, practical, structured English engineering articles using clean HTML (<h2>, <h3>, <p>, <ul><li>) with concrete process parameters and a short FAQ section at the end. Return JSON with keys: title, excerpt, seoTitle, seoDescription, contentHtml, tags.",
    temperature: 0.5,
  },
  translationAi: {
    apiUrl: "https://api.openai.com/v1/chat/completions",
    apiKey: "",
    model: "gpt-4o-mini",
    temperature: 0.2,
    glossary: "KC Induction, KOTRON, IGBT, DSP, PWHT, OEM, ODM",
  },
  jobs: [],
  logs: [],
};
