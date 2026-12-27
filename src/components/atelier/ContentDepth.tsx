import { ChevronDown } from "lucide-react";
import { bins, formats, workflow } from "@/src/data/contentStudio";

export default function ContentDepth() {
  return <section id="content-options" className="studio-wrap production">
    <h2>One edit, five formats.</h2>
    <p>We cut for the screen where people will see it. The framing, titles and captions change with the crop.</p>
    <ul className="production-formats">
      {formats.map(format => <li key={format.name}>
        <div><span style={{aspectRatio:format.ratio}}/></div>
        <strong>{format.name}</strong><small>{format.use}</small>
      </li>)}
    </ul>
    <h3>From brief to delivery</h3>
    <ol className="production-steps">{workflow.map(step => <li key={step}>{step}</li>)}</ol>
    <div className="production-bins">
      <div><h3>Inside the studio</h3><p>Explore the work we make with Adobe Creative Cloud, DaVinci Resolve and the rest of our tools.</p></div>
      <div>{bins.map(bin => <details key={bin.id}>
        <summary>{bin.name}<ChevronDown size={19}/></summary>
        <ul>{bin.make.map(item => <li key={item}>{item}</li>)}</ul>
        <p>{bin.apps.map(([,name]) => name).join(" · ")}</p>
      </details>)}</div>
    </div>
  </section>;
}
