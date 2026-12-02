import { AudiencePage } from "@/features/landing/components/audience-page";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("hiring", "/for/hiring-recruiters");

export default function Page() {
  return <AudiencePage audience="hiring" />;
}
