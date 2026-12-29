import Link from "next/link";
import { SpotlightCard } from "./ReactBits";

/** A real sample, marked the way the workspace marks it. The marks sweep in like a highlighter. */
export function HeroDemo() {
  return (
    <SpotlightCard className="demo">
      <p className="demo-from">Message from a client</p>
      <p className="demo-text">
        <span className="hl confirmed d1">We need a website for our salon</span>. <span className="hl confirmed d2">Show our services and prices</span>, and <span className="hl unclear d3">let people book</span>. Keep it <span className="hl unclear d4">simple</span>. <span className="hl confirmed d5">We’ll send photos</span>. <span className="hl excluded d6">No online shop for now</span>.
      </p>
      <ul className="demo-key">
        <li><span className="dot confirmed" />3 confirmed</li>
        <li><span className="dot unclear" />2 unclear</li>
        <li><span className="dot missing" />5 never mentioned</li>
        <li><span className="dot excluded" />1 not included</li>
      </ul>
      <Link href="/freelancer?sample=1" className="btn sun">Open this example</Link>
    </SpotlightCard>
  );
}
