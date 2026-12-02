import { CalculatorPage } from "@/features/landing/components/calculator-page";
import { marketingMetadata } from "@/features/landing/metadata";

export const generateMetadata = () => marketingMetadata("calculator", "/resources/split-calculator");

export default function Page() {
  return <CalculatorPage />;
}
