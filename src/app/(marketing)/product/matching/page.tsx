import { MatchingPage } from "@/features/landing/components/product-pages";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("matching", "/product/matching");

export default function Page() {
  return <MatchingPage />;
}
