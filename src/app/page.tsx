import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";
import { HeroLines, SpotlightCard } from "@/components/ReactBits";

export default function Home() {
  return (
    <>
      <section className="hero">
        <HeroLines />
        <div className="hero-in">
          <div className="hero-say">
            <h1>Vague request in.<br />Clear brief out.</h1>
            <p className="lead">ScopeLens sorts a client’s message into what’s confirmed, unclear, missing and ruled out, with their own words beside every item.</p>
          </div>
          <HeroDemo />
        </div>
      </section>
      <section className="page ways" aria-label="Choose your side">
        <SpotlightCard className="way" surface="#cfeaff" light="#2b3fd8"><Link href="/freelancer"><span>I’m a freelancer</span><b>Paste a client’s message</b><i>Get a brief, a checklist and the questions to ask</i></Link></SpotlightCard>
        <SpotlightCard className="way" surface="#ffdcd2" light="#e0452a"><Link href="/client"><span>I’m a client</span><b>Describe what I need</b><i>Six plain questions, then try features before you choose</i></Link></SpotlightCard>
      </section>
      <section className="page">
        <h2>“No online shop for now” contains the words “online shop”</h2>
        <p className="lead">A tool that only copies words would put that shop in your scope. So the AI only suggests, and three things stand between its suggestion and your brief.</p>
        <div className="three">
          <div><h3>Its words must exist</h3><p>Code looks for each quote in the original message. If the words aren’t there, the item is blocked and you’re told.</p></div>
          <div><h3>Its meaning must agree</h3><p>Code checks for “no”, “maybe”, “later” and vague words around the quote, and moves the item if the AI got it wrong.</p></div>
          <div><h3>You decide</h3><p>Anything open stays “To be confirmed”. When the client replies, you see each change before and after, and nothing moves until you accept it.</p></div>
        </div>
      </section>
      <section className="page" id="privacy">
        <h2>How your text is handled</h2>
        <ul className="plain">
          <li><b>Sent for analysis:</b> the message goes to this site’s server and, when the AI is on, to Google’s Gemini. On Gemini’s free tier Google may use that text, so please use made-up requests or remove names and private details.</li>
          <li><b>Saved:</b> only in your own browser. There is no database and no account. You can delete your work at any time.</li>
          <li><b>If the AI is off or fails:</b> ScopeLens switches to basic mode, which uses fixed rules, and says so on the page.</li>
          <li><b>Limits:</b> the AI and the rules can both misread a message. A person should always check the brief.</li>
        </ul>
        <p className="small">Built with Next.js, TypeScript, Zod and the Gemini API. FloatingLines, DotField, SpotlightCard and GlareHover are from React Bits. Fonts: DM Sans and Inter. ChatGPT and Claude helped plan and build this project.</p>
      </section>
    </>
  );
}
