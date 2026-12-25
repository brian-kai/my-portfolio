import { joined } from "../components/line-breaks";
import StatusBadge from "../components/status-badge";
import { aboutIntro, heroIntro, place, workingTraits } from "../home-content";
import { homeLayout as layout, sideNavLink } from "../home-layout";
import { copyright } from "../site-config";
import { homeSections } from "../site-links";
import PageSkeleton from "./page-skeleton";
import { Block, Brand, Button, Heading, TextLines } from "./parts";

/**
 * The homepage's first screen: from lg the sidebar (brand, headline, intro, section nav, links) and
 * About beside it; below lg the bar, the hero and About under it. Its boxes and its copy are the
 * page's own (app/home-layout.ts, app/home-content.ts), so everything stays put when that arrives.
 */
export default function HomeSkeleton() {
  return (
    <PageSkeleton navLine="below-lg">
      <div className={layout.bar}>
        <div className={layout.barRow} data-skeleton="bar">
          <Block className="h-10 w-10 shrink-0 rounded-[var(--radius-md)]" />
          <Brand />
          <Button label="Resume" arrow="external" className={layout.barResume} />
        </div>
      </div>

      <div className={layout.split}>
        <div className={layout.sidebar} data-skeleton="sidebar">
          <div className={layout.glow} />

          <div className="min-w-0">
            <div className={layout.brand}>
              <Brand />
            </div>
            <div className={layout.hero}>
              <StatusBadge text={<TextLines text={heroIntro.status} />} className={layout.status} />
              <p className={layout.greeting}>
                <TextLines text="Hi, I'm Kevin Huang" />
              </p>
              <div className={layout.headline} data-skeleton="headline">
                <TextLines text={heroIntro.headline} />
              </div>
              <p className={layout.intro} data-skeleton="intro">
                <TextLines text={heroIntro.text} />
              </p>
              <div className={layout.actions} data-skeleton="actions">
                <Button label={heroIntro.projects} className={layout.projectsAction} />
                <Button label="Resume" arrow="external" className={layout.resumeAction} />
                <Button label={heroIntro.contact} arrow="right" className={layout.contactAction} />
              </div>
            </div>
          </div>

          <div className="relative hidden lg:block" data-skeleton="nav">
            <div className="grid">
              {homeSections.map((item, index) => (
                <div key={item.href}>
                  {/* The page opens with its first section marked (app/side-nav.tsx). */}
                  <span className={`${sideNavLink} ${index === 0 ? "[--rule:4.5]" : ""}`}>
                    <TextLines text={String(index + 1).padStart(2, "0")} className="side-nav-index" />
                    <span className="side-nav-rule" />
                    <TextLines text={item.label} className="side-nav-label" />
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className={layout.sidebarEnd} data-skeleton="sidebar-end">
            <div className={layout.sidebarEndRow}>
              <div className="-ml-2.5 flex items-center gap-1">
                {["github", "linkedin", "email"].map((link) => (
                  <span key={link} className="inline-flex h-10 w-10 items-center justify-center">
                    <Block className="h-[1.125rem] w-[1.125rem] rounded" />
                  </span>
                ))}
              </div>
              <p className={layout.place}>
                <TextLines text={place} />
              </p>
            </div>
            <p className={layout.copyright}>
              <TextLines text={copyright} />
            </p>
          </div>
        </div>

        <div className={layout.column} data-skeleton="column">
          <div className={`${layout.section} ${layout.about}`} data-skeleton="about">
            <Heading eyebrow={aboutIntro.eyebrow} title={aboutIntro.title} className="mb-10" />

            <div className={layout.aboutGrid}>
              <div className={layout.portraitColumn}>
                <div className={`skeleton-shimmer ${layout.portrait}`} data-skeleton="portrait" />
                <div className={layout.facts} data-skeleton="facts">
                  <p className={layout.program}>
                    <TextLines text={aboutIntro.facts.program} />
                  </p>
                  <p className={layout.focus}>
                    {joined(aboutIntro.facts.focus.map((topic) => <TextLines key={topic} text={topic} />), "", "")}
                  </p>
                  <p className={layout.factsPlace}>
                    <TextLines text={place} />
                  </p>
                </div>
              </div>

              <div className="min-w-0">
                <p className={layout.lead} data-skeleton="lead">
                  <TextLines text={aboutIntro.lead} />
                </p>
                <div className={layout.paragraphs} data-skeleton="paragraphs">
                  {aboutIntro.paragraphs.map((paragraph) => (
                    <p key={paragraph} className={layout.paragraph}>
                      <TextLines text={paragraph} />
                    </p>
                  ))}
                </div>
              </div>
            </div>

            <div className={layout.work}>
              <p className={layout.workLabel}>
                <TextLines text="How I work" />
              </p>
              <div className={layout.workCards} data-skeleton="work">
                {workingTraits.map((card) => (
                  <div key={card.title} className={layout.workCard}>
                    <div className={layout.workTitle}>
                      <TextLines text={card.title} />
                    </div>
                    <div className={layout.workPoints}>
                      {card.points.map(([principle, support]) => (
                        <div key={principle} className={layout.workPoint}>
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-line-strong" />
                          <span>
                            <TextLines text={principle} className="font-semibold text-ink" />
                            <span className="block">
                              <TextLines text={support} />
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-auto pt-4">
                      <div className="border-t border-white/5 pt-3">
                        <span className="link-arrow min-h-6 text-ink-muted">
                          <TextLines text={card.link.label} />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
