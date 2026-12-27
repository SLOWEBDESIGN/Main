import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Expand, Monitor, Pause, Play, Smartphone, X } from "lucide-react";
import { extensionProject, websiteProjects } from "@/src/data/atelier";

const sites = ["fulfillment", "swim", "s2s"].map(id => websiteProjects.find(site => site.id === id)!);
const collection = [...sites, extensionProject];
type Project = typeof collection[number];

function Recording({ project, mobile = false, play, controls = false }: {
  project: Project; mobile?: boolean; play: boolean; controls?: boolean;
}) {
  const player = useRef<HTMLVideoElement>(null);
  const path = "/media/previews/" + project.id + (mobile ? "-mobile" : "-desktop");
  useEffect(() => {
    const video = player.current;
    if (!video || !play) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => undefined);
      else video.pause();
    }, { threshold: 0.25 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [play, path]);
  return <span className={mobile ? "folio-phone" : "folio-screen"}>
    {project.id === "waylight" ? <img src={path + ".jpg"} alt="Waylight reading controls on a sample article" /> :
      <video ref={player} muted loop playsInline preload="none" poster={path + ".jpg"} controls={controls}
        src={path + ".mp4"} aria-label={project.name + (mobile ? " phone preview" : " desktop preview")} />}
  </span>;
}

function ProjectViewer({ project, auto, onClose }: {project: Project; auto: boolean; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState(false);
  const demo = project.id === "waylight";
  useEffect(() => {
    const node = dialog.current!;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    node.showModal();
    return () => { node.close(); document.documentElement.style.overflow = overflow; };
  }, []);
  return <dialog ref={dialog} className="folio-viewer" aria-labelledby="project-title"
    onCancel={onClose} onClick={e => { if (e.target === dialog.current) onClose(); }}>
    <div>
      <header>
        <h2 id="project-title">{project.name}</h2>
        {!demo && <div role="group" aria-label="Preview size">
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={16}/>Desktop</button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={16}/>Phone</button>
        </div>}
        <button type="button" aria-label="Close preview" onClick={onClose}><X size={22}/></button>
      </header>
      {demo ? <iframe title="Waylight running on a sample page" src="/demos/waylight/index.html" /> :
        <div className="folio-preview" data-piece={project.id}>
          <Recording key={String(phone)} project={project} mobile={phone} play={auto} controls />
        </div>}
      <div className="folio-caption">
        <div>
          <h3>{project.title}</h3>
          <p>{demo && "Use the Waylight icon above to change the sample page. "}{project.description}</p>
          <ul>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
        </div>
        {project.url && <a href={project.url} target="_blank" rel="noopener noreferrer" className="studio-link">{demo ? "Get Waylight" : "Visit site"}<ArrowUpRight size={17}/></a>}
      </div>
    </div>
  </dialog>;
}

export default function StudioWork({ reduced }: { reduced: boolean }) {
  const [opened, setOpened] = useState<Project | null>(null);
  const [motion, setMotion] = useState<boolean | null>(null);
  const playing = motion ?? !reduced;
  return <section id="work" className="studio-wrap folio">
    <div className="folio-title">
      <h1>Selected work</h1>
      <button className="studio-action" type="button" onClick={() => setMotion(!playing)}>
        {playing ? <Pause size={15} /> : <Play size={15}/>}{playing ? "Pause previews" : "Play previews"}
      </button>
    </div>
    <div className="folio-grid">
      {collection.map(project => <article key={project.id}>
        <button className="folio-preview" type="button" data-piece={project.id} aria-label={"Preview " + project.name}
          aria-haspopup="dialog" onClick={() => setOpened(project)}>
          <Recording project={project} play={playing && !opened}/>
          {project.id !== "waylight" && <Recording project={project} mobile play={playing && !opened}/>}
          <span className="folio-expand"><Expand size={17}/></span>
        </button>
        <div className="folio-info">
          <div><h2>{project.name}</h2><p>{project.category}</p></div>
          <div className="folio-actions">
            <button type="button" className="studio-link" aria-haspopup="dialog" onClick={() => setOpened(project)}>
              {project.id === "waylight" ? "Try demo" : "Preview"}
            </button>
            {project.url && <a className="studio-link" href={project.url} target="_blank" rel="noopener noreferrer"
              aria-label={"Visit " + project.name}><ArrowUpRight size={19}/></a>}
          </div>
        </div>
      </article>)}
    </div>
    <div className="folio-foot"><a href="/process" className="studio-link">See how this site evolved <ArrowUpRight size={18}/></a>
      <a href="/projects" className="studio-link">Explore Fun Projects <ArrowUpRight size={18}/></a>
    </div>
    {opened && <ProjectViewer project={opened} auto={playing} onClose={() => setOpened(null)}/>}
  </section>;
}
