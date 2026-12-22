import Arrow from "./arrow-icon";
import { files } from "./site-links";

/** The résumé, a PDF in a new tab: the same words and arrow on every page. `className` gives the look and size. */
export default function ResumeButton({ className }: { className: string }) {
  return (
    <a href={files.resume} target="_blank" rel="noopener noreferrer" className={`btn ${className}`}>
      Resume <Arrow kind="external" />
    </a>
  );
}
