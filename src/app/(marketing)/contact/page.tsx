import { ContactPage } from "@/features/landing/components/company-pages";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("contact", "/contact");

export default function Page() {
  return <ContactPage />;
}
