import { AboutPage } from "@/features/landing/components/company-pages";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("about", "/about");

export default function Page() {
  return <AboutPage />;
}
