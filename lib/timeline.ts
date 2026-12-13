export type ExperienceGroup = "work-research" | "teaching-sharing";
export type TimelineView =
  | { group: "all"; expanded: boolean }
  | { group: ExperienceGroup; expanded: false };

export function nextView(view: TimelineView, action: TimelineView["group"] | "toggle"): TimelineView {
  if (action === "toggle") {
    return view.group === "all" ? { group: "all", expanded: !view.expanded } : view;
  }
  return action === view.group ? view : { group: action, expanded: false };
}
