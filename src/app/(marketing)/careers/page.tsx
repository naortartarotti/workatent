import { CareersPage } from "@/features/landing/components/company-pages";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("careers", "/careers");

export default function Page() {
  return <CareersPage />;
}
