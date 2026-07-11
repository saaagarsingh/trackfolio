export type SiteConfig = {
  role: string;
  company: string;
};

export const SITE_CONFIGS: Record<string, SiteConfig> = {
  "linkedin.com": {
    role: ".job-details-jobs-unified-top-card__job-title, h1.top-card-layout__title",
    company:
      ".job-details-jobs-unified-top-card__company-name, a.topcard__org-name-link",
  },
  "naukri.com": {
    role: "h1.jd-header-title, .styles_jd-header-title__rZwM1",
    company: ".jd-header-comp-name, .styles_jd-header-comp-name__MvqAI",
  },
  "indeed.com": {
    role: "h1.jobsearch-JobInfoHeader-title",
    company: "[data-testid='inline-company-name']",
  },
};
