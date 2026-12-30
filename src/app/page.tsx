import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";
import { DriftWall, GlareHover, SpotlightCard } from "@/components/ReactBits";
import { TemplateVideo } from "@/components/TemplateCard";
import { templateById, TEMPLATES } from "@/lib/templates";

const WALL = ["hair-salon", "creative-agency", "bakery", "fitness", "language-school", "florist", "design-studio", "burger-restaurant", "toy-store", "wedding-planner", "accountant", "architecture", "group-fitness", "juice-bar", "nail-salon", "home-renovation", "event", "daycare", "perfumery", "veterinary"];
const FRONT = ["burger-restaurant", "group-fitness", "design-studio", "florist", "accountant", "nail-salon"];

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-wall" inert aria-hidden="true"><DriftWall images={WALL.map((id) => `/templates/${id}/poster.webp`)} columns={4} tile={330} /></div>
        <div className="hero-say">
          <h1><span>Vague message in.</span> <span>Clear brief out.</span></h1>
          <p className="lead">Clients say “modern, simple, you know”. ScopeLens finds what they really asked for, what they didn’t, and what to ask next.</p>
          <div className="acts"><Link className="btn big" href="/freelancer">Paste a client’s message</Link><Link className="btn ghost big" href="/client">I’m the client</Link></div>
        </div>
      </section>

      <section className="band sky">
        <h2>Tap any phrase to see what happens to it</h2>
        <HeroDemo />
        <p className="after">It also spots what was never mentioned: the pages, who writes the text, the date, the budget and what “finished” means. <Link href="/freelancer?sample=1">Open this message in ScopeLens</Link></p>
      </section>

      <section className="band lilac">
        <h2>Clients point at a real website instead of guessing at words</h2>
        <p className="lead">{TEMPLATES.length} working sites, sorted by trade, each with your client’s own business name on it. They choose a look, tap the parts they need, try booking both ways, and the brief writes itself.</p>
        <div className="wall">{FRONT.map((id) => { const t = templateById(id)!; return (
          <GlareHover key={id}><Link className="tcard" href={`/client?look=${id}`}><TemplateVideo id={id} /><span className="tcard-say"><b>{t.what}</b><span>{t.mood}</span></span></Link></GlareHover>); })}</div>
        <div className="acts"><Link className="btn big" href="/client">Try it with your business name</Link></div>
      </section>

      <section className="band coral">
        <h2>“No online shop for now” contains the words “online shop”</h2>
        <p className="lead">Copying words isn’t understanding. The AI only suggests, and every suggestion has to get past three checks.</p>
        <div className="gates">
          <SpotlightCard className="gate" surface="var(--card)" light="#2f49f5"><h3>The words must exist</h3><p>Code looks for each quote in the original message. No match, no entry: the item is blocked and you’re told.</p></SpotlightCard>
          <SpotlightCard className="gate" surface="var(--card)" light="#2f49f5"><h3>The meaning must agree</h3><p>Code reads the words around the quote for “no”, “maybe”, “later” and vague terms, and moves the item if the AI got it wrong.</p></SpotlightCard>
          <SpotlightCard className="gate" surface="var(--card)" light="#2f49f5"><h3>You must accept it</h3><p>Open points stay “To be confirmed”. When the client replies, you see each change before and after. Nothing moves by itself.</p></SpotlightCard>
        </div>
      </section>

      <section className="band plainband" id="privacy">
        <h2>How your text is handled</h2>
        <ul className="plain">
          <li><b>Freelancer side:</b> the message goes to this site’s server and, when the AI is on, to Google’s Gemini. On Gemini’s free tier Google may use that text, so use made-up requests or remove names and private details first.</li>
          <li><b>Client side:</b> answers stay in the browser. Near the end, a short summary without the business name is sent once to suggest up to two follow-up questions.</li>
          <li><b>Saved:</b> only in your own browser. There is no database and no account.</li>
          <li><b>Template previews</b> load their photos from Unsplash and their fonts from Google. They run in a sealed frame that can’t read your brief.</li>
          <li><b>If the AI is off or fails:</b> ScopeLens switches to basic mode, which uses fixed rules, and says so on the page.</li>
          <li><b>Limits:</b> the AI and the rules can both misread a message. A person should always check the brief.</li>
        </ul>
        <p className="small">Website templates by <a href="https://8b.com" rel="noreferrer" target="_blank">8B</a>, MIT licence, with photos from Unsplash (<a href="/templates/CREDITS.md">full credits</a>). SideRays, DriftWall, ElasticSlider, ClickSpark, GlareHover and SpotlightCard are from React Bits. Built with Next.js, Motion, Zod, Lucide icons, pdf-lib and the Gemini API. ChatGPT and Claude helped plan and build this project.</p>
      </section>
    </div>
  );
}
