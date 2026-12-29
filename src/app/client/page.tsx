import type { Metadata } from "next";
import { ClientFlow } from "./flow";
export const metadata: Metadata = { title: "Client: describe what you need" };
export default function Page() {
  return <ClientFlow />;
}
