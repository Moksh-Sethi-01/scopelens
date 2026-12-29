"use client";
import { useState } from "react";
import { BookingPreview } from "@/components/BookingPreview";
import { Copy } from "@/components/Copy";
import { Dots } from "@/components/ReactBits";

const ANSWER = {
  approve: "For booking, we want staff to approve each request (option A).",
  instant: "For booking, we want customers to book a free slot instantly (option B).",
};
export function PreviewPage() {
  const [chosen, setChosen] = useState<"approve" | "instant" | null>(null);
  return (
    <div className="page narrow co">
      <Dots side="client" />
      <h1>Which way should booking work?</h1>
      <p className="lead">Your freelancer sent you this page. Try both as if you were a customer, then pick one. This is only an example: nothing is booked or sent.</p>
      <BookingPreview chosen={chosen} onChoose={setChosen} />
      <div className="bar" aria-live="polite">
        {chosen ? <><p><b>Your answer:</b> {ANSWER[chosen]}</p><Copy text={ANSWER[chosen]} label="Copy my answer" kind="btn sun" /><p className="small">Paste it into your reply to the freelancer.</p></> : <p>Choose A or B and you’ll get a sentence to paste into your reply. Neither fits? Tell your freelancer in your own words.</p>}
      </div>
    </div>
  );
}
