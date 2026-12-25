import type { GuideSlug } from "@/lib/guides/guide-slugs";

export type GuideStep = {
  heading: string;
  text: string;
  image: string;
  imageAlt: string;
};

export type Guide = {
  slug: GuideSlug;
  title: string;
  description: string;
  intro: string;
  kicker: string;
  needs: string[];
  steps: [GuideStep, ...GuideStep[]];
  tips: string[];
  notes?: string[];
  video?: { youTubeId: string; title: string; channel: string };
};

export type Guides = { [Slug in GuideSlug]: Guide & { slug: Slug } };
