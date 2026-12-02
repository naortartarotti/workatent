import { AudiencePage } from "@/features/landing/components/audience-page";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("independent", "/for/independent-recruiters");

export default function Page() {
  return <AudiencePage audience="independent" />;
}
