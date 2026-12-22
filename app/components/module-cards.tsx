import TagList from "./tag-list";
import { words } from "./words";

export type SystemModule = { title: string; summary: string; steps: string[]; methods: string[] };

/** The three modules of a system: what each is for, its steps and its methods. */
export default function ModuleCards({ modules, className }: { modules: SystemModule[]; className: string }) {
  return (
    <div className={`grid gap-4 lg:grid-cols-3 ${className}`} data-reveal-group>
      {modules.map(({ title, summary, steps, methods }, module) => (
        <article key={title} className="surface-card flex flex-col p-5 md:p-6">
          <p className="mono-label text-accent">MODULE 0{module + 1}</p>
          <h3 className="card-title mt-2 text-xl">{words(title)}</h3>
          <p className="mt-2 text-sm leading-6 text-ink-secondary">{words(summary)}</p>
          <ol className="mt-5 grid gap-3 border-t border-line-subtle pt-4">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-6 text-ink">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[rgb(var(--accent)/0.24)] bg-[rgb(var(--accent)/0.045)] font-mono text-xs font-medium text-accent">
                  {index + 1}
                </span>
                <span>{words(step)}</span>
              </li>
            ))}
          </ol>
          <TagList items={methods} className="mt-auto pt-5" />
        </article>
      ))}
    </div>
  );
}
