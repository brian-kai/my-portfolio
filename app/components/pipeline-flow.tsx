import { Fragment } from "react";
import Icon from "./icons";
import { words } from "./words";

export type PipelineStep = {
  index: string;
  title: string;
  detail: string;
  accent?: boolean;
};

/** From one step to the next: down on phones, across from md. */
export function FlowArrow() {
  return <Icon name="right" className="h-4 w-4 rotate-90 self-center text-[rgb(var(--accent)/0.85)] md:mx-0.5 md:rotate-0" />;
}

/** Steps with an arrow between them: a row from md up, a column on phones. */
export default function PipelineFlow({ label, steps, className }: { label: string; steps: PipelineStep[]; className: string }) {
  return (
    <div data-spotlight className={`surface-panel p-5 md:p-6 ${className}`}>
      <p className="mono-label mb-4">{label}</p>
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
        {steps.map((step, index) => (
          <Fragment key={step.title}>
            {index > 0 ? <FlowArrow /> : null}
            <div
              className={`surface-inset flex flex-1 flex-col justify-center px-4 py-3.5 ${
                step.accent ? "border-[rgb(var(--accent)/0.24)] bg-[rgb(var(--accent)/0.045)]" : ""
              }`}
            >
              <span className="mono-label mb-1 text-accent">{step.index}</span>
              <p className="font-semibold leading-snug tracking-tight text-ink">{words(step.title)}</p>
              <p className={`mt-1 text-sm leading-6 ${step.accent ? "text-ink" : "text-ink-secondary"}`}>
                {words(step.detail)}
              </p>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
