import LightboxImage from "../lightbox-image";
import { curves, glow, straights } from "./diagram-motion";
import diagram from "./images/llama-system-diagram.svg";

const viewBox = `0 0 ${diagram.width} ${diagram.height}`;

/**
 * The LLaMA 3 system diagram; a click opens it in the viewer.
 *
 * What moves inside a picture makes the browser draw the whole picture again for every frame. So on the
 * page the picture stands still (#still, see its <style>), and what moves in it are layers that move by
 * themselves: the glow lies under the picture, whose cards cover it, and the dots run over its links.
 */
export default function SystemDiagram() {
  return (
    <LightboxImage
      image={diagram}
      preview={{ ...diagram, src: `${diagram.src}#still` }}
      alt="LLaMA 3 個人化產品行銷文案生成系統架構圖"
      look="plain"
    >
      <svg viewBox={viewBox} aria-hidden="true" className="diagram-motion -z-10 bg-[#070a0d]">
        <radialGradient id="diagram-glow">
          <stop offset="0" stopColor="#34d399" stopOpacity="0.32" />
          <stop offset="0.55" stopColor="#f59e0b" stopOpacity="0.08" />
          <stop offset="1" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
        <circle className="diagram-glow" {...glow} fill="url(#diagram-glow)" />
      </svg>
      <svg viewBox={viewBox} aria-hidden="true" className="diagram-motion">
        {/* On a curve each dot goes all the way, the next one following 24 behind. It ends at the edge of a card. */}
        {curves.map(({ x, y, flip }) => (
          <g key={y} transform={`translate(${x} ${y}) scale(1 ${flip})`}>
            <svg y="-2" width="40" height="74" viewBox="0 -2 40 74">
              {[0, 1, 2, 3].map((place) => (
                <path key={place} className="diagram-dot" style={{ animationDelay: `${-1.6 * place}s` }} d="M0 0H2" />
              ))}
            </svg>
          </g>
        ))}
        {/* On a straight stretch a row of dots, 24 apart, moves on by one and starts again. */}
        {straights.map(({ x, y, turn, length, run }) => (
          <g key={`${x} ${y} ${turn}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <svg y="-2" width={length} height="4">
              <path className="diagram-row" d={`M${-(run || 24)} 2H${length}`} />
            </svg>
          </g>
        ))}
      </svg>
    </LightboxImage>
  );
}
