import Arrow from "./arrow-icon";
import { resumeHref } from "./site-config";

/** The résumé, a PDF in a new tab: the same words and arrow on every page. `className` gives the look and size. */
export default function ResumeButton({ className }: { className: string }) {
  return (
    <a href={resumeHref} target="_blank" rel="noopener noreferrer" className={`btn ${className}`}>
      Resume <Arrow kind="external" />
    </a>
  );
}
