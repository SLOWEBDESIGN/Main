import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronsLeftRight, Pause, Play } from "lucide-react";
import { process } from "@/src/data/atelier";
import ModernRevisionPreview from "./ModernRevisionPreview";
import type { BrandVariant } from "@/src/lib/schema";

const drafts = [
  ["Original", "The first site put a list of services and a consultation button front and center."],
  ["Revision 1", "The first redesign gave the type more room and brought interactive tools into the story."],
  ["Revision 2", "A video monitor and editing timeline put the studio’s film work alongside its websites."],
  ["Today", "The staircase took over the opening. Each collection now has its own page."],
];
const last = drafts.length - 1;
const capture = (i: number) => "/media/previews/revision-" + i + ".jpg";

export default function RevisionStack({variant, theme, reduced}: {
  variant: BrandVariant; theme: "light" | "dark"; reduced: boolean;
}) {
  const [selected, setSelected] = useState(last);
  const [split, setSplit] = useState(42);
  const [compare, setCompare] = useState(true);
  const [tour, setTour] = useState(false);
  const [ready, setReady] = useState(false);
  const screen = useRef<HTMLDivElement>(null);

  function choose(index: number, play = false) {
    setCompare(false);
    setTour(play);
    setSelected(index);
    if (index !== selected || compare) setReady(false);
    if (screen.current) screen.current.scrollTop = 0;
  }
  // A tour uses the same scroll position as manual inspection. A visitor can
  // interrupt it and read any part of a draft without fighting an animation.
  useEffect(() => {
    const node = screen.current;
    if (!tour || !node || !ready) return;
    let frame = 0, previous = 0, progress = node.scrollTop, dwell = 0;
    const tick = (now: number) => {
      const delta = previous ? Math.min(50, now - previous) : 0;
      previous = now;
      if (node.getBoundingClientRect().bottom > 0 && node.getBoundingClientRect().top < window.innerHeight) {
        const end = node.scrollHeight - node.clientHeight;
        if (progress < end) {
          progress += delta * node.clientHeight / 2200;
          node.scrollTop = progress;
        } else if ((dwell += delta) > 1000) {
          if (selected === last) setTour(false);
          else { setSelected(selected + 1); setReady(false); }
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [tour, selected, ready]);

  return <>
    <section className="studio-wrap drafts" id="approach">
      <div className="drafts-copy">
        <h1>From first draft <br/>to launch.</h1>
        <p>See how this site changed. Drag the divider to compare the two designs, or open a draft to scroll through it.</p>
        <div className="drafts-picker" role="group" aria-label="Website versions">
          {drafts.map(([label], i) => <button key={label} type="button" aria-pressed={!compare && i === selected}
            onClick={() => choose(i)}><img src={capture(i)} alt=""/>{label}</button>)}
        </div>
        <div className="drafts-actions">
          <button type="button" className="studio-action" aria-pressed={compare}
            onClick={() => { setTour(false); setCompare(true); setSplit(42); }}>
            <ChevronsLeftRight size={17}/>Compare
          </button>
          {!reduced && <button type="button" className="studio-action" onClick={() => {
            if (compare || (!tour && selected === last)) choose(0, true);
            else setTour(!tour);
          }}>{tour ? <Pause size={15}/> : <Play size={15}/>}{tour ? "Pause tour" : "Play tour"}</button>}
        </div>
      </div>
      <figure className="drafts-demo">
        <div className="drafts-browser">
          <div aria-hidden="true"><i/><i/><i/></div>
          {compare ? <div className="drafts-compare">
            <img src={capture(last)} alt="Staircase redesign"/>
            <img src={capture(0)} alt="The original site" style={{clipPath:"inset(0 "+(100-split)+"% 0 0)"}}/>
            <span style={{left:split + "%"}}><ChevronsLeftRight size={20}/></span>
            <input aria-label="Show more of the original design" type="range" min={0} max={100} value={split}
              onChange={e => setSplit(Number(e.target.value))}/>
          </div> : <div ref={screen} key={selected} className="drafts-scroll" role="region" tabIndex={0}
            aria-label={drafts[selected][0] + " website preview"} onWheel={() => setTour(false)}
            onTouchStart={() => setTour(false)} onKeyDown={() => setTour(false)} onPointerDown={() => setTour(false)}>
            {selected === last ? <ModernRevisionPreview variant={variant} theme={theme} onReady={() => setReady(true)}/> :
              <img src={"/media/previews/revision-" + selected + "-full.jpg"} alt={drafts[selected][0]} onLoad={() => setReady(true)}/>}
          </div>}
        </div>
        <figcaption aria-live="polite">{compare ? <><span>Original</span><span>Staircase redesign</span></> : drafts[selected][1]}</figcaption>
      </figure>
    </section>
    <section className="studio-wrap milestones">
      <h2>How we work</h2>
      <ol>{process.map(([number,title,description]) => <li key={number}>
        <span>{number}</span><h3>{title}</h3><p>{description}</p>
      </li>)}</ol>
      <a className="studio-link" href="/legacy">Open the original site <ArrowUpRight size={17}/></a>
    </section>
  </>;
}
