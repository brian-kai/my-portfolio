import { Fragment } from "react";
import { words } from "./words";

export type PipelineStep = {
  index?: string;
  title: string;
  detail: string;
  accent?: boolean;
};

type PipelineFlowProps = {
  label?: string;
  steps: PipelineStep[];
  className?: string;
};

function FlowArrow() {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center text-[rgb(var(--accent)/0.85)] md:px-0.5"
    >
      <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 rotate-90 md:rotate-0"
      >
        <path d="M4 10h11m-4-4.5L15.5 10 11 14.5" />
      </svg>
    </span>
  );
}

export default function PipelineFlow({ label, steps, className }: PipelineFlowProps) {
  if (steps.length === 0) {
    return null;
  }

  return (
    <div data-spotlight className={`surface-panel p-5 md:p-6${className ? ` ${className}` : ""}`}>
      {label ? (
        <p className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink-muted">
          {label}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
        {steps.map((step, idx) => (
          <Fragment key={`${step.title}-${idx}`}>
            {idx > 0 ? <FlowArrow /> : null}
            <div
              className={`surface-inset flex flex-1 flex-col justify-center px-4 py-3.5${
                step.accent
                  ? " border-[rgb(var(--accent)/0.24)] bg-[rgb(var(--accent)/0.045)]"
                  : ""
              }`}
            >
              {step.index ? (
                <span className="mb-1 font-mono text-xs font-medium tracking-[0.16em] text-[rgb(var(--accent))]">
                  {step.index}
                </span>
              ) : null}
              <p className="font-semibold leading-snug tracking-tight text-ink">{words(step.title)}</p>
              <p
                className={`mt-1 text-sm leading-6 ${
                  step.accent ? "text-ink" : "text-ink-secondary"
                }`}
              >
                {words(step.detail)}
              </p>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
