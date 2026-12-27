"use client";
import { useEffect, useRef, useState } from "react";
import type { DayFacts, Story } from "@/lib/types";
import BirthdayWheel from "/Users/benyaminlouwrens/florida-man/app/components/BirthdayWheel";


import { haptic, setFeedback, stopSpin } from "@/lib/feedback";

const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const lengths = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
type Props = {
  mode: "pick" | "draw" | "reveal"; month: number; day: number; date: string;
  stories: Story[]; active: number; facts: DayFacts | null; person: string | null; random: boolean;
  error: string; shareMessage: string;
  onMonth: (value: number) => void; onDay: (value: number) => void; onStory: (value: number) => void;
  onSpin: () => void; onRandom: () => void; onHome: () => void; onPick: () => void; onShare: () => void;
  onBirthday: (name: string) => void;
};

export default function CasinoMachine(p: Props) {
  const [sheet, setSheet] = useState<"famous" | "day" | "help" | null>(null);
  const [sound, setSound] = useState(false), [vibrate, setVibrate] = useState(true);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [birthdayFacts, setBirthdayFacts] = useState<DayFacts | null>(null);
  const [birthdayLoading, setBirthdayLoading] = useState(false);
  const [stopped, setStopped] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    try { setSound(localStorage.getItem("fm-sound") === "true"); setVibrate(localStorage.getItem("fm-haptics") !== "false"); } catch {}
    setPreferencesReady(true);
    return stopSpin;
  }, []);
  useEffect(() => { if (!preferencesReady) return; setFeedback(sound, vibrate); try { localStorage.setItem("fm-sound", String(sound)); localStorage.setItem("fm-haptics", String(vibrate)); } catch {} }, [sound, vibrate, preferencesReady]);
  useEffect(() => {
    if (sheet !== "famous") return;
    const controller = new AbortController();
    setBirthdayFacts(null); setBirthdayLoading(true);
    fetch(`/api/day?month=${p.month}&day=${p.day}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Birthday facts unavailable"); return response.json() as Promise<DayFacts>; })
      .then(facts => { if (!controller.signal.aborted) setBirthdayFacts(facts); })
      .catch(() => {}).finally(() => { if (!controller.signal.aborted) setBirthdayLoading(false); });
    return () => controller.abort();
  }, [sheet, p.month, p.day]);
  useEffect(() => {
    if (sheet) { dialog.current?.showModal(); const before = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = before; }; }
    dialog.current?.close();
  }, [sheet]);
  useEffect(() => { if (p.mode === "reveal") resultHeading.current?.focus({ preventScroll: true }); }, [p.mode]);
  useEffect(() => {
    setStopped(0);
    if (p.mode !== "draw") return;
    const first = setTimeout(() => { setStopped(1); haptic(); }, 900);
    const second = setTimeout(() => { setStopped(2); haptic(); }, 1250);
    return () => { clearTimeout(first); clearTimeout(second); };
  }, [p.mode]);
  function selectStory(index: number) { p.onStory(index); haptic(); }
  const story = p.stories[p.active];
  const count = p.stories.length;
  return <main className="casino-app">

    <section className={`slot-cabinet slot-cabinet--${p.mode}`} aria-label="Florida Man birthday machine">
      <div className="cabinet-screw screw-left" aria-hidden="true" /><div className="cabinet-screw screw-right" aria-hidden="true" />
      <header className="casino-marquee"><span className="marquee-palm" aria-hidden="true">✳</span><div><h1>FLORIDA MAN</h1><p>The birthday headline machine</p></div><span className="marquee-palm" aria-hidden="true">✳</span></header>
      <div className="marquee-bulbs" aria-hidden="true" />
      <div className="machine-readout" role="status">{p.mode === "draw" ? "Reels rolling. Florida incoming." : p.mode === "reveal" ? `${count === 3 ? "JACKPOT · " : count === 2 ? "DOUBLE · " : ""}${count} Florida ${count === 1 ? "Man" : "Men"} on ${p.random ? "this day" : "your day"}` : "Pick your birthday. See what turns up."}</div>
      <div className="cabinet-window">
        {p.mode !== "reveal" ? <div className="reel-deck">
          <div className="reel-labels"><span>Month</span><span>Day</span></div>
          {p.mode === "pick" ? <div className="date-picker"><BirthdayWheel label="Birthday month" labels={months} value={p.month} onChange={p.onMonth} /><BirthdayWheel label="Birthday day" labels={Array.from({ length: lengths[p.month - 1] }, (_, i) => String(i + 1).padStart(2, "0"))} value={p.day} onChange={p.onDay} /></div> : <div className="mechanical-reels" aria-label="Spinning birthday reels">{[months, Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0"))].map((values, i) => <div className="mechanical-drum" key={i}>{stopped > i ? <div className="stopped-drum"><span>{values[((i === 0 ? p.month : p.day) - 2 + values.length) % values.length]}</span><strong>{values[(i === 0 ? p.month : p.day) - 1]}</strong><span>{values[(i === 0 ? p.month : p.day) % values.length]}</span></div> : <div className="mechanical-strip">{[...values, ...values].map((value, index) => <span key={index}>{value}</span>)}</div>}</div>)}</div>}
          <span className="payline payline-left" aria-hidden="true">▸</span><span className="payline payline-right" aria-hidden="true">◂</span>
          <p className="reel-instruction">{p.mode === "draw" ? "Hold tight. The reels stop one at a time." : "Drag slowly to choose · Flick to spin"}</p>
        </div> : <div className="result-deck">
          <div className="result-date"><span>{p.person ? `${p.person}’s birthday` : p.random ? "Random draw" : "Your birthday"}</span><strong>{p.date}</strong></div>
          <h2 className="result-count" ref={resultHeading} tabIndex={-1}>{count === 1 ? "Your Florida Man." : `${count} Florida Men. One date.`}</h2>
          {count > 1 && <nav className="story-tabs" aria-label="Choose a story">{p.stories.map((item, i) => <button key={item.id} aria-label={`Show story ${i + 1} of ${count}`} aria-current={i === p.active ? "true" : undefined} onClick={() => selectStory(i)}>Story {i + 1}<span>{item.year}</span></button>)}</nav>}
          {story && <article className="headline-ticket" key={story.id} onTouchStart={event => { const target = event.currentTarget; target.dataset.startX = String(event.touches[0].clientX); }} onTouchEnd={event => { const delta = event.changedTouches[0].clientX - Number(event.currentTarget.dataset.startX); if (Math.abs(delta) > 45 && count > 1) selectStory((p.active + (delta < 0 ? 1 : count - 1)) % count); }}>
            <div className="ticket-meta"><span>Florida file {p.active + 1} / {count}</span><time dateTime={story.date}>{story.date.slice(0, 4)}</time></div>
            <h3>{story.headline}</h3><div className="ticket-source"><span>{story.source}</span></div>
          </article>}
          {count > 1 && <button className="next-story" onClick={() => selectStory((p.active + 1) % count)}>Next Florida Man <span>{p.active + 1} of {count} →</span></button>}
        </div>}
      </div>
      {p.error && <p className="casino-error" role="alert">{p.error}</p>}
      <div className="cabinet-controls">
        {p.mode === "draw" ? <button className="spin-control" onClick={p.onPick}>Cancel draw</button> : <button className="spin-control" onClick={p.mode === "pick" ? p.onSpin : p.onRandom}><span aria-hidden="true">✦</span>{p.mode === "pick" ? "Go" : "SPIN AGAIN"}<span aria-hidden="true">✦</span></button>}
        {p.mode === "pick" ? <button className="small-control" onClick={p.onRandom}>⤨<span>Random</span></button> : p.mode === "reveal" ? <span /> : <span className="small-control control-lamp" aria-hidden="true">●</span>}
      </div>
      <div className="cabinet-underbar">{p.mode === "reveal" ? <button onClick={p.onPick}>Pick another day</button> : <span>No year. No account. Just Florida.</span>}</div>

      <p className="casino-share-status" role="status">{p.shareMessage || "Published headlines. Original sources."}</p>
    </section>
  </main>;
}
