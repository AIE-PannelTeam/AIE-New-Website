import { PolicyPending, policyMetadata } from "@/features/legal/PolicyPending";

export const metadata = policyMetadata("Privacy Policy");

export default function Page() {
  return <PolicyPending title="Privacy Policy" />;
}
