import { PolicyPending, policyMetadata } from "@/features/legal/PolicyPending";

export const metadata = policyMetadata("Terms of Use");

export default function Page() {
  return <PolicyPending title="Terms of Use" />;
}
