import type { Metadata } from "next";
import { Workspace } from "./workspace";
export const metadata: Metadata = { title: "Freelancer: paste a client’s message" };
export default function Page() {
  return <Workspace />;
}
