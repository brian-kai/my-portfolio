import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import fc from "fast-check";
import { laidOut, launchBrowser, nextClientIp, startServer } from "./harness.mjs";

let server, browser;
before(async () => {
  server = await startServer(Number(process.env.E2E_INTERACTIONS_PORT ?? 3104));
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

async function home(t, width) {
  const page = await browser.newPage({
    viewport: { width, height: width < 768 ? 844 : 900 },
    extraHTTPHeaders: { "x-forwarded-for": nextClientIp() },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.goto(server.baseUrl, { waitUntil: "networkidle" });
  await laidOut(page);
  // Network idle can precede hydration. Contact installs this link on the frame
  // after mount, once the homepage effects (including Escape) are registered.
  await page.locator('#contact a[href^="mailto:"]').waitFor({ state: "attached" });
  return page;
}

for (const width of [375, 1440]) {
  test(`independent skill and timeline selections under mixed actions at ${width}px`, async (t) => {
    const page = await home(t, width);
    const chips = page.locator("#skills button[aria-pressed]");
    const groups = page.locator("#experience button[aria-pressed]");
    const toggle = page.locator("#experience button[aria-expanded]");
    const count = await chips.count();
    const sizes = await groups.locator("span:last-child").evaluateAll(nodes => nodes.map(n => Number(n.textContent)));
    const folded = await page.locator("#experience ol > li:visible").count();
    const pressed = buttons => buttons.evaluateAll(nodes => nodes.flatMap((n, i) => n.ariaPressed === "true" ? [i] : []));
    const choose = fc.oneof(
      fc.integer({ min: 0, max: count - 1 }).map(skill => ({ skill })),
      fc.integer({ min: 0, max: sizes.length - 1 }).map(group => ({ group })),
      fc.constantFrom("toggle", "Escape", "reset"),
    );
    await fc.assert(fc.asyncProperty(fc.array(choose, { minLength: 8, maxLength: 16 }), async actions => {
      await page.keyboard.press("Escape");
      assert.deepEqual(await pressed(chips), [], "Escape clears the initial selection");
      await groups.first().press("Enter");
      if (await toggle.getAttribute("aria-expanded") === "true") await toggle.press("Enter");
      let skill = null, group = 0, expanded = false;
      for (const action of actions) {
        if (action === "Escape" || action === "reset") {
          if (action === "Escape") await page.keyboard.press("Escape");
          else if (skill !== null) await page.locator("#skills button[aria-label^=清除]").press("Enter");
          skill = null;
        } else if (action === "toggle") {
          if (group === 0) {
            await toggle.press("Enter");
            expanded = !expanded;
          }
        } else if ("group" in action) {
          if (group !== action.group) expanded = false;
          group = action.group;
          await groups.nth(group).press("Enter");
        } else {
          await chips.nth(action.skill).press("Enter");
          skill = skill === action.skill ? null : action.skill;
        }
        assert.deepEqual(await pressed(chips), skill === null ? [] : [skill]);
        assert.deepEqual(await pressed(groups), [group]);
        assert.equal(await toggle.isVisible(), group === 0);
        assert.equal(await page.locator("#experience ol > li:visible").count(), group || expanded ? sizes[group] : folded);
      }
    }), { numRuns: 5, seed: Number(process.env.FC_SEED ?? 2613) });
  });
}

test("zoom limits, drag without click, reset, Escape and reopen", async (t) => {
  const page = await home(t, 1440);
  const trigger = page.locator('#projects button[aria-label*="n8n"]');
  const dialog = page.getByRole("dialog");
  const ready = () => page.waitForFunction(() => {
    const img = document.querySelector('[role="dialog"] img');
    return img?.sizes.endsWith("px") && img.complete && img.naturalWidth > 0;
  });
  const stage = dialog.locator('[class*="overflow-auto"]');
  const zoom = () => dialog.locator('[aria-label^="目前縮放"]').textContent();
  await trigger.click();
  await ready();
  const opening = await zoom();
  for (let i = 0; i < 8; i++) await page.keyboard.press("=");
  assert.equal(await zoom(), "600%");
  // Zoom changes srcset. Wait for the final high-resolution candidate and layout
  // before testing the drag, otherwise the busy browser can still be resizing.
  await dialog.locator("img").evaluate(async img => {
    await img.decode();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const box = await stage.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const left = () => stage.evaluate(el => el.scrollLeft);
  const before = await left();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 85, y, { steps: 5 });
  await page.mouse.up();
  const after = await left();
  assert.ok(after > before, `drag: ${before} → ${after}`);
  assert.equal(await zoom(), "600%");
  await page.keyboard.press("0");
  assert.equal(await zoom(), "100%");
  assert.equal(await left(), 0);
  await page.keyboard.press("=");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  await trigger.press("Enter");
  await ready();
  assert.equal(await zoom(), opening);
});

test("only the latest clipboard attempt can announce a result, and feedback expires", async t => {
  const page = await home(t, 375);
  const button = page.locator("#contact button[aria-live]");
  const notices = page.getByRole("button", { name: "關閉通知" });
  const idle = await button.textContent();
  await page.evaluate(() => {
    window.writes = [];
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: text => new Promise((resolve, reject) => window.writes.push({ text, resolve, reject })),
    } });
  });
  await button.click();
  await button.click();
  await page.evaluate(() => window.writes[1].resolve());
  await notices.first().waitFor();
  const success = await button.textContent();
  assert.notEqual(success, idle);
  assert.equal(await page.evaluate(() => window.writes[1].text), await page.locator('#contact a[href^="mailto:"]').evaluate(a => a.href.slice(7)));
  await page.evaluate(() => window.writes[0].reject());
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await button.textContent(), success);
  assert.equal(await notices.count(), 1);
  await notices.click();
  await button.click();
  await page.evaluate(() => window.writes[2].reject());
  await notices.first().waitFor();
  assert.match(await button.textContent(), /失敗/);
  await button.click(); // A pending permission prompt must not pin an earlier result.
  await notices.first().waitFor({ state: "detached", timeout: 5000 });
  assert.equal(await button.textContent(), idle);
});

test("without a working clipboard, both copy buttons say so, recover, and leave the address one click away", async t => {
  const page = await home(t, 1440);
  const contact = page.locator("#contact button[aria-live]");
  const sidebar = page.getByRole("button", { name: "複製 Email 地址", exact: true });
  const notices = page.getByRole("button", { name: "關閉通知" });
  const idle = await contact.textContent();
  const icon = await sidebar.innerHTML();
  // Not there at all (an http: page, an old browser), or there and refused.
  for (const clipboard of ["undefined", "{}", "{ writeText: () => Promise.reject(new DOMException('no', 'NotAllowedError')) }", "{ writeText() { throw new TypeError('no') } }"]) {
    await page.evaluate(`Object.defineProperty(navigator, "clipboard", { configurable: true, value: ${clipboard} })`);
    for (const button of [contact, sidebar]) {
      await button.click();
      await page.getByText("無法複製，請直接點擊 Email 寄信").waitFor();
      if (button === contact) assert.match(await contact.textContent(), /失敗/, clipboard);
      else assert.equal(await sidebar.innerHTML(), icon, `${clipboard}: the sidebar shows a tick`);
      await notices.click();
    }
  }
  assert.match(await page.locator('#contact a[href*="@"]').getAttribute("href"), /^mailto:/);
  await page.waitForFunction(text => document.querySelector("#contact button[aria-live]").textContent === text, idle);
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: text => { window.copied = text; return Promise.resolve(); } } }));
  await sidebar.click();
  await page.getByText("已複製 Email 地址").waitFor();
  assert.equal(`mailto:${await page.evaluate(() => window.copied)}`, await page.locator('#contact a[href*="@"]').getAttribute("href"));
});

test("a zoomed image can be panned from the keyboard, and the arrow keys change image everywhere else", async t => {
  const page = await home(t, 1440);
  await page.goto(`${server.baseUrl}/conference`, { waitUntil: "networkidle" });
  await laidOut(page);
  await page.locator("main button.surface-card-interactive").first().click();
  const dialog = page.getByRole("dialog");
  const stage = dialog.locator('[class*="overflow-auto"]');
  const place = () => stage.evaluate(el => ({ focused: el === document.activeElement, left: el.scrollLeft, top: el.scrollTop }));
  const title = () => dialog.locator("h2").textContent();
  await page.waitForFunction(() => document.querySelector('[role="dialog"] img')?.sizes.endsWith("px") && !document.querySelector('[role="dialog"] [role="status"]'));
  const first = await title();
  const tabs = async () => {
    for (let step = 0; step < 14; step++) {
      await page.keyboard.press("Tab");
      if ((await place()).focused) return true;
    }
    return false;
  };
  assert.equal(await tabs(), false, "at fit there is nothing to pan, so nothing to stop at");
  for (let step = 0; step < 4; step++) await page.keyboard.press("=");
  assert.equal(await tabs(), true, "Tab never reaches the zoomed image");
  assert.ok(await stage.evaluate(el => getComputedStyle(el).outlineStyle !== "none"), "no focus ring on the stage");
  for (const [key, side] of [["ArrowDown", "top"], ["ArrowRight", "left"], ["ArrowUp", "top"], ["ArrowLeft", "left"]]) {
    const before = (await place())[side];
    await page.keyboard.press(key);
    const forward = key === "ArrowDown" || key === "ArrowRight";
    await page.waitForFunction(([side, before, forward]) => {
      const el = document.activeElement;
      const now = side === "top" ? el.scrollTop : el.scrollLeft;
      return forward ? now > before : now < before;
    }, [side, before, forward], { timeout: 2000 });
  }
  assert.equal(await title(), first, "panning changed the image");
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await title(), first, "off the stage, → is the next image");
  // A click on the image zooms it; it must not take the arrow keys with it.
  await page.waitForFunction(() => !document.querySelector('[role="dialog"] [role="status"]'));
  const second = await title();
  await dialog.locator("img").click();
  await page.keyboard.press("ArrowRight");
  assert.notEqual(await title(), second, "after a click, → is still the next image");
});

test("Back preserves an expanded timeline even without session storage", async t => {
  const page = await home(t, 1440);
  await page.evaluate(() => Object.defineProperty(window, "sessionStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); },
  }));
  const toggle = page.locator("#experience button[aria-expanded]");
  await toggle.click();
  const link = page.locator("#experience ol li:visible a").last();
  const href = await link.getAttribute("href");
  await link.click();
  await page.waitForURL(url => url.pathname === href);
  await page.goBack();
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
});

test("a malformed fragment cannot break hydration", async t => {
  const page = await home(t, 375);
  await page.goto(server.baseUrl + "/#%E0%A4", { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.locator("#projects").isVisible(), true);
});

test("重新嘗試 on the error page fetches the page again and shows it", async () => {
  const page = await browser.newPage({ extraHTTPHeaders: { "x-forwarded-for": nextClientIp() } });
  // The page asks the browser whether it has a mouse (card-spotlight.tsx), which fails while `broken` is set.
  await page.addInitScript(() => {
    const { matchMedia } = window;
    window.broken = true;
    window.matchMedia = (query) => {
      if (window.broken) throw new Error("broken");
      return matchMedia(query);
    };
  });
  await page.goto(server.baseUrl);
  const retry = page.getByRole("button", { name: "重新嘗試" });
  await retry.waitFor();

  await page.evaluate(() => { window.broken = false; });
  const fetchedAgain = page.waitForRequest(
    (request) => new URL(request.url()).searchParams.has("_rsc") && !request.headers()["next-router-prefetch"],
    { timeout: 5000 },
  );
  await Promise.all([fetchedAgain, retry.click()]);
  await page.locator("#contact").waitFor();
  await page.close();
});

test("keyboard focus is visible and reduced motion disables animated transitions", async t => {
  const page = await home(t, 1440);
  await page.keyboard.press("Tab");
  for (const selector of ["#skills button[aria-pressed]", "#experience button[aria-pressed]", "#contact button[aria-live]"]) {
    const button = page.locator(selector).first();
    await button.focus();
    const visible = await button.evaluate(el => {
      const css = getComputedStyle(el);
      return el.matches(":focus-visible") && (css.outlineStyle !== "none" || css.boxShadow !== "none");
    });
    assert.ok(visible, selector);
  }
  assert.equal(await page.evaluate(() => {
    const motion = value => value.split(",").some(s => parseFloat(s) > 0.001);
    return [...document.querySelectorAll("*")].some(el => {
      const css = getComputedStyle(el);
      return motion(css.transitionDuration) || motion(css.animationDuration) || css.scrollBehavior === "smooth";
    });
  }), false);
  // A size that changes is there at once. After a breakpoint a 0.01ms transition still drew a frame at the
  // old one: the homepage's right column 0px wide, its text wrapped to pieces.
  assert.equal(await page.evaluate(() => {
    const column = document.querySelector("#about").parentElement;
    column.style.flexGrow = "2";
    return getComputedStyle(column).flexGrow;
  }), "2");
});

test("a pending viewer download is cancellable and never clears the skill", async t => {
  const page = await home(t, 1440);
  const trigger = page.locator('#projects button[aria-label*="n8n"]');
  const pinned = page.locator('#skills button[aria-pressed="true"]');
  const skill = await pinned.textContent();
  let download;
  const resume = Promise.withResolvers();
  await page.route("**/*.js", async route => {
    download = route.request();
    await resume.promise;
    await route.continue();
  });
  await trigger.click();
  try {
    await page.getByRole("dialog").getByRole("status").waitFor({ timeout: 4000 });
    assert.equal(await page.getByRole("dialog").locator("img").count(), 0);
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.equal(await pinned.textContent(), skill);
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
  } finally {
    resume.resolve();
  }
  assert.ok(download, "opening the viewer requested a deferred script");
  assert.ok((await download.response()).ok());
  await page.waitForLoadState("networkidle");
  assert.equal(await page.getByRole("dialog").count(), 0);
  await trigger.click();
  await page.getByRole("dialog").locator("img").waitFor();
});
