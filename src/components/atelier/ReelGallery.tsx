import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, Pause, Play, VolumeX } from "lucide-react";
import { getReelsForBrand } from "@/src/data/reels";
import type { BrandVariant } from "@/src/lib/schema";
import ContentDepth from "./ContentDepth";

const gallery = new Set(["nothing-comes-back", "between-stops", "lambda-casino-night"]);
function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export default function ReelGallery({ reduced, variant }: {reduced: boolean; variant: BrandVariant}) {
  const reels = getReelsForBrand(variant).filter(item => gallery.has(item.id));
  const [index, setIndex] = useState(0);
  const [manual, setManual] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const item = reels[index];
  const autoplay = manual ?? !reduced;
  const multiple = reels.length > 1;

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && autoplay) void video.play().catch(() => setPlaying(false));
      else video.pause();
    }, {threshold: 0.2});
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [autoplay, item.id]);

  useEffect(() => {
    const video = player.current;
    if (!video) return;
    const sync = () => { video.controls = document.fullscreenElement === video; };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [item.id]);

  function select(i: number) {
    const next = (i + reels.length) % reels.length;
    if (next === index && player.current) player.current.currentTime = 0;
    setIndex(next);
    setTime(0);
    setFailed(false);
    setManual(true);
  }
  function toggle() {
    const video = player.current;
    if (!video) return;
    if (video.paused) {
      setManual(true);
      if (failed) { setFailed(false); video.load(); }
      void video.play().catch(() => setPlaying(false));
    } else { setManual(false); video.pause(); }
  }
  function fullscreen() {
    const video = player.current as (HTMLVideoElement & {webkitEnterFullscreen?: () => void}) | null;
    if (!video) return;
    if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    else void video.requestFullscreen?.().catch(() => { video.controls = true; });
  }

  return <>
    <section className="cinema" id="reels">
      <div className="cinema-glow" style={{backgroundImage: "url(" + item.poster + ")"}} aria-hidden="true"/>
      <div className="cinema-layout studio-wrap">
        <h1>Reels</h1>
        <div className="cinema-stage">
          {multiple && [-1,1].map(delta => {
            const neighbor = reels[(index + delta + reels.length) % reels.length];
            return <button className="cinema-wing" key={delta} type="button" onClick={() => select(index + delta)}
              aria-label={"Show " + neighbor.title}><img src={neighbor.poster} alt=""/></button>;
          })}
          <div className="cinema-player">
            <video key={item.id} ref={player} src={item.src} poster={item.poster} aria-label={item.title}
              muted playsInline loop preload="metadata" onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)}/>
            <button className="cinema-hit" type="button" aria-label={multiple ? "Next reel" : "Toggle playback"}
              onClick={multiple ? () => select(index + 1) : toggle}/>
            <div className="cinema-controls">
              {failed && <span>Preview unavailable. Press play to retry.</span>}
              <button type="button" aria-label={playing ? "Pause reel" : "Play reel"} onClick={toggle}>
                {playing ? <Pause size={19} fill="currentColor"/> : <Play size={19} fill="currentColor"/>}
              </button>
              <time>{clock(time)}</time>
              <input type="range" aria-label="Reel position" min={0} max={item.seconds} step={0.05} value={Math.min(item.seconds,time)}
                onChange={event => { if (player.current) player.current.currentTime = Number(event.target.value); }} />
              <button type="button" aria-label="Full screen" onClick={fullscreen}><Maximize size={16}/></button>
            </div>
          </div>
          <div className="cinema-nav">
            {multiple && <button type="button" aria-label="Previous film" onClick={() => select(index - 1)}><ChevronLeft size={19}/></button>}
            <span><VolumeX size={15}/> Silent preview</span>
            {multiple && <button type="button" aria-label="Next film" onClick={() => select(index + 1)}><ChevronRight size={19}/></button>}
          </div>
        </div>
        <div className="cinema-tracks">
          <div className="cinema-list" role="group" aria-label="Choose a reel">
            {reels.map((reel,i) => <button type="button" key={reel.id} aria-pressed={index === i} onClick={() => select(i)}>
              <img src={reel.poster} alt=""/><strong>{reel.title}</strong><time>{clock(Math.round(reel.seconds))}</time>
              {index === i && playing ? <span className="meter" aria-hidden="true"><i/><i/><i/><i/></span> : <Play size={15}/>}
            </button>)}
          </div>
          <div aria-live="polite" className="cinema-notes">
            <p>{item.summary}</p>
            <span>{item.craft.join("  ·  ")}</span>
          </div>
        </div>
      </div>
    </section>
    <ContentDepth />
  </>;
}
