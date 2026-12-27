import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { capabilities } from "@/src/data/atelier";

const photos = [
  ["desk", "At my desk", "Ben at his desk with a project open on a wide monitor"],
  ["helicopter", "At the airfield", "Ben standing next to a helicopter"],
  ["kitchen", "Making sausage", "Ben making sausage in the kitchen with two others"],
  ["portrait", "Out in the sun", "Ben outdoors with sunglasses on his head"],
];
const src = (index: number) => "/media/about/ben-" + photos[index][0] + ".jpg";

export default function AboutSection({ city }: { city: string }) {
  const [active, setActive] = useState(0);
  return <section id="about">
    <div className="studio-wrap biography">
      <div className="biography-copy">
        <h1>I&rsquo;m Ben.</h1>
        <p>I design websites, cut films and build tools in {city}, California.</p>
        <p>I started this studio in spring 2026 after years of building for the web. When you send a project in, I&rsquo;m the one who reads it and the one you&rsquo;ll work with.</p>
        <p>Other builders bring me their tricky cases. I ask for second opinions too, and I bring in a specialist when a project needs one. Keeping the studio small is why there&rsquo;s a queue.</p>
        <a className="studio-link" href="/projects">What I build for fun <ArrowUpRight size={18}/></a>
      </div>
      <figure className="album">
        <button className="album-print" type="button" aria-label="Next photo" onClick={() => setActive((active + 1) % photos.length)}>
          <img key={active} src={src(active)} alt={photos[active][2]}/>
          <span aria-live="polite">{photos[active][1]}</span>
        </button>
        <figcaption>{photos.map((photo,i) => <button type="button" key={photo[0]} aria-pressed={i === active}
          aria-label={photo[1]} onClick={() => setActive(i)}><img src={src(i)} alt=""/></button>)}</figcaption>
      </figure>
    </div>
    <div className="studio-wrap approach">
      <div><h2>What I bring to a project</h2>
        <p>A visitor should be able to tell what you do and take the next step without hunting for it. I start there, whether I&rsquo;m planning the first page or refining a site that&rsquo;s been live for years.</p>
        <p>My tools include Adobe Creative Cloud, DaVinci Resolve and Blender.</p>
        <a className="studio-link" href="/process">See my process <ArrowUpRight size={17}/></a>
      </div>
      <dl>{capabilities.map(([title,description]) => <div key={title}>
        <dt>{title}</dt><dd>{description}</dd>
      </div>)}</dl>
    </div>
  </section>;
}
