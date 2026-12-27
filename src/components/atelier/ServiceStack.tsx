import { useState } from "react";
import { ArrowUpRight, ArrowRight, Code, Film, Globe, Layers, Minus, Palette, Pause, Play, Plus, Search } from "lucide-react";
import { serviceGroups } from "@/src/data/atelier";
import { groups as presence } from "@/src/components/CapabilityEcosystem";
import { ToolRibbon } from "@/src/components/studio/ToolRibbon";

const icons = [Globe, Film, Code, Palette, Search, Layers];
const colors = ["#87d2e2", "#b6aafa", "#abceb6", "#f7ab94", "#a7bef5", "#edcd81"];

function Illustration({index}: {index:number}) {
  return <div className="service-art" style={{color:colors[index]}} aria-hidden="true">
    <div className="service-plates">
      <div className="service-plate plate-floor"/>
      <div className="service-plate plate-lines"><i/><i/><i/></div>
      <div className="service-plate plate-design" key={index}>
        {index === 0 && <img src="/media/previews/swim-desktop.jpg" alt=""/>}
        {index === 1 && <div className="art-films">{["between-stops","nothing-comes-back","lambda-casino-night"].map(name =>
          <img key={name} src={"/media/reels/"+name+".jpg"} alt=""/>)}</div>}
        {index === 2 && <img src="/media/previews/waylight-desktop.jpg" alt=""/>}
        {index === 3 && <div className="art-type"><b>Aa</b><div>{colors.map(color => <i key={color} style={{background:color}}/>)}</div></div>}
        {index === 4 && <svg viewBox="0 0 300 170">
          <path d="M24 25H276M24 65H276M24 105H276M24 145H276" stroke="#52617e" strokeDasharray="4 4"/>
          <path d="M24 135L72 94L115 107L164 58L210 69L276 21" fill="none" stroke="currentColor" strokeWidth="6"/>
          {[ [24,135],[72,94],[115,107],[164,58],[210,69],[276,21] ].map(([x,y]) => <circle key={x} cx={x} cy={y} r={7} fill="#fff"/>)}
        </svg>}
        {index === 5 && <div className="art-cut">{[0,1,2,3].map(row => <div key={row}>{[0,1,2].map(part =>
          <i key={part} style={{flex:1+(row+part)%3,background:colors[row+part]}}/>)}</div>)}</div>}
      </div>
    </div>
  </div>;
}

export default function ServiceStack({slo, reduced}: {slo:boolean; reduced:boolean}) {
  const [active, setActive] = useState<number | null>(0);
  const [motion, setMotion] = useState<boolean | null>(null);
  const playing = motion ?? !reduced;
  const show = active ?? 0;

  function toggle(index: number, button: HTMLButtonElement) {
    const opening = index !== active;
    setActive(opening ? index : null);
    if (!opening) return;
    // Closing a taller panel above this one may shift the new title behind the bar.
    requestAnimationFrame(() => {
      const panel = button.closest("article");
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      if (rect.top < 90 || rect.bottom > window.innerHeight) {
        panel.scrollIntoView({ block: "nearest", behavior: reduced ? "instant" : "smooth" });
      }
    });
  }
  return <section id="capabilities">
    <div className="studio-wrap service-menu">
      <div className="service-directory">
        <h1>Services</h1>
        {serviceGroups.map((group,i) => {
          const Icon = icons[i];
          const open = active === i;
          return <article key={group.id}>
            <h2><button type="button" aria-expanded={open} aria-controls={"service-" + group.id}
              onClick={event => toggle(i, event.currentTarget)}>
              <Icon size={21}/>{group.title}{open ? <Minus size={19}/> : <Plus size={19}/>}
            </button></h2>
            <div id={"service-" + group.id} hidden={!open}>
              <p>{group.detail}</p>
              <ul>{group.items.map(item => <li key={item}>{item}</li>)}</ul>
              <a className="studio-link" href="/#queue">Start a project <ArrowUpRight size={16}/></a>
            </div>
          </article>;
        })}
      </div>
      <div className="service-display">
        <Illustration index={show}/>
        <p>{serviceGroups[show].short}</p>
        {slo && (show === 0 || show === 2) ? <a className="studio-link" href="/work">See the work <ArrowUpRight size={16}/></a> :
          <a className="studio-link" href={show === 1 ? "/reels" : "/reels#content-options"}>{show === 1 ? "Watch the reels" : "Explore production options"} <ArrowUpRight size={16}/></a>}
      </div>
    </div>
    <div className="studio-wrap presence">
      <h2>From domain to launch</h2>
      <p>Follow the parts of a project from getting online to growing an audience.</p>
      <div className="presence-map">{presence.map(({id,label,items},i) => <div key={id}>
        <h3>{label}{i < presence.length - 1 && <ArrowRight aria-hidden="true" size={18}/>}</h3>
        <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
      </div>)}</div>
    </div>
    <div className="studio-wrap studio-tools" data-playing={playing}>
      <div><h2>Our toolkit</h2><button className="studio-action" type="button" onClick={() => setMotion(!playing)}>
        {playing ? <Pause size={15}/> : <Play size={15}/>}{playing ? "Pause" : "Play"}</button></div>
      <ToolRibbon/>
      <p>Tools and platforms we work with. No affiliation or endorsement implied.</p>
      <a className="studio-link" href="/reels#content-options">Creative tools and formats <ArrowUpRight size={17}/></a>
    </div>
  </section>;
}
