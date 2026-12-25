import {
  GuidePageView,
  getGuideMetadata,
} from "@/features/guides/components/guide-page-view";

const SLUG = "pos-terminal-setup";

export function generateMetadata() {
  return getGuideMetadata(SLUG);
}

export default function GuidePage() {
  return <GuidePageView slug={SLUG} />;
}
