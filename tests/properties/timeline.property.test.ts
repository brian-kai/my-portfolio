import assert from "node:assert/strict";
import test from "node:test";
import fc from "fast-check";
import { nextView, type TimelineView } from "../../lib/timeline";

test("only All folds, switching resets expansion and reselecting preserves it", () => {
  const action = fc.constantFrom("all", "work-research", "teaching-sharing", "toggle");
  fc.assert(fc.property(fc.array(action), actions => {
    let view: TimelineView = { group: "all", expanded: false };
    for (const step of actions) {
      const previous: TimelineView = view;
      view = nextView(previous, step);
      if (step === "toggle") {
        assert.equal(view.group, previous.group);
        assert.equal(view.expanded, previous.group === "all" && !previous.expanded);
      } else {
        assert.equal(view.group, step);
        assert.equal(view.expanded, previous.group === step && previous.expanded);
      }
    }
  }));
});
