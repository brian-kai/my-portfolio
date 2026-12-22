import LightboxImage from "../lightbox-image";
import { cards, curves, straights } from "./diagram-motion";
import diagram from "./images/llama-system-diagram.svg";

/**
 * The LLaMA 3 system diagram; a click opens it in the viewer.
 *
 * What moves inside a picture makes the browser draw the whole picture again for every frame. So on the
 * page the picture stands still (#still, see its <style>), and the dots running along its links and
 * the glow behind LLaMA 3 are drawn over it, in the same places, as layers that move by themselves.
 */
export default function SystemDiagram() {
  return (
    <LightboxImage
      src={diagram}
      preview={{ ...diagram, src: `${diagram.src}#still` }}
      alt="LLaMA 3 個人化產品行銷文案生成系統架構圖"
      surface="dark"
      roundedClassName="rounded-xl"
      className="h-auto w-full"
    >
      <svg viewBox={`0 0 ${diagram.width} ${diagram.height}`} aria-hidden="true" className="diagram-motion">
        <radialGradient id="diagram-glow">
          <stop offset="0" stopColor="#34d399" stopOpacity="0.32" />
          <stop offset="0.55" stopColor="#f59e0b" stopOpacity="0.08" />
          <stop offset="1" stopColor="#34d399" stopOpacity="0" />
        </radialGradient>
        <clipPath id="diagram-behind-cards">
          <path
            clipRule="evenodd"
            d={`M0 0H${diagram.width}V${diagram.height}H0Z${cards
              .map(({ x, y, width, height, radius: r }) => {
                const corner = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx * r} ${dy * r}`;
                const [across, down] = [width - 2 * r, height - 2 * r];
                return `M${x + r} ${y}h${across}${corner(1, 1)}v${down}${corner(-1, 1)}h${-across}${corner(-1, -1)}v${-down}${corner(1, -1)}Z`;
              })
              .join("")}`}
          />
        </clipPath>
        <g clipPath="url(#diagram-behind-cards)">
          <circle className="diagram-glow" cx="849" cy="318" r="230" fill="url(#diagram-glow)" />
          {/* On a curve each dot goes all the way, the next one following 24 behind. */}
          {curves.map(({ x, y, flip }) => (
            <g key={y} transform={`translate(${x} ${y}) scale(1 ${flip})`}>
              {[0, 1, 2, 3].map((place) => (
                <path key={place} className="diagram-dot" style={{ animationDelay: `${-1.6 * place}s` }} d="M0 0H2" />
              ))}
            </g>
          ))}
        </g>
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
