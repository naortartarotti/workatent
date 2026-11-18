import { AudiencePage } from "@/features/landing/components/audience-page";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("agencies", "/for/agencies");

export default function Page() {
  return <AudiencePage audience="agencies" />;
}
