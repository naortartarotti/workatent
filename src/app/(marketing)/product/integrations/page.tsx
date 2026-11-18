import { IntegrationsPage } from "@/features/landing/components/product-pages";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("integrations", "/product/integrations");

export default function Page() {
  return <IntegrationsPage />;
}
