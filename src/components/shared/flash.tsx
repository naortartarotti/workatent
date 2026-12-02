import { CircleCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";

export function Flash({ message }: { message: string }) {
  return (
    <Alert tone="success" icon={CircleCheck} className="items-center px-4 [&>svg]:mt-0">
      {message}
    </Alert>
  );
}
