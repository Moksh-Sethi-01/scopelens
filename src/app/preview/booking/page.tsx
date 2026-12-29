import type { Metadata } from "next";
import { PreviewPage } from "./view";
export const metadata: Metadata = { title: "Try two ways to book" };
export default function Page() {
  return <PreviewPage />;
}
