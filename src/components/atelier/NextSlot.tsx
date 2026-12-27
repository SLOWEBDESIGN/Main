import { StepLink } from "./Step";
import type { AtelierView } from "./AtelierHome";

const closing = {
  work: "What should we build next?",
  process: "Ready for a first draft?",
  reels: "Have footage in mind?",
  services: "What do you need?",
  about: "Tell me about your idea.",
};

export default function NextSlot({view}: {view: Exclude<AtelierView, "home">}) {
  return <section className="studio-wrap studio-end" aria-labelledby="next-title">
    <h2 id="next-title">{closing[view]}</h2>
    <StepLink large href="/#queue">{view === "reels" ? "Talk about a reel" : "Start a project"}</StepLink>
  </section>;
}
