import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const script = fs.readFileSync("src/orga_drone/static/js/studio.js", "utf8");
const start = script.indexOf("const COLOR_MODE_KEY");
const end = script.indexOf("applyColorModePreference(readColorModePreference());", start);
assert.ok(start >= 0 && end > start);
const source = script.slice(start, end);

function makeButton(mode) {
  return {
    dataset: { imageMode: mode },
    classList: {
      values: new Set(),
      toggle(name, active) {
        if (active) this.values.add(name);
        else this.values.delete(name);
      },
    },
    attrs: {},
    listeners: [],
    setAttribute(name, value) {
      this.attrs[name] = value;
    },
    addEventListener(name, fn) {
      this.listeners.push({ name, fn });
    },
  };
}

function modeContext(
  stored,
  { storageThrows = false, imageHidden = true, clipHidden = true } = {}
) {
  const panel = { dataset: {}, hidden: imageHidden };
  const creative = makeButton("creative");
  const pro = makeButton("pro");
  const root = { dataset: {} };
  const dock = { hidden: true };
  const clipInspector = { hidden: clipHidden };
  const collageInspector = { hidden: true };
  const scopesSection = { open: false };
  const storage = new Map();
  if (stored) storage.set("orga-drone.studio.color-mode", stored);
  const localStorage = storageThrows
    ? {
        getItem() {
          throw new Error("storage blocked");
        },
        setItem() {
          throw new Error("storage blocked");
        },
      }
    : {
        getItem: (key) => storage.get(key) || null,
        setItem: (key, value) => storage.set(key, value),
      };
  const byId = {
    "inspector-image-panel": panel,
    "studio-root": root,
    "studio-preview-scopes": dock,
    "inspector-image-section-scopes": scopesSection,
    "inspector-clip": clipInspector,
    "inspector-collage": collageInspector,
    "inspector-image-section-basic": { open: false },
    "inspector-managed-color": { open: false },
  };
  const context = {
    window: { localStorage },
    document: {
      getElementById: (id) => byId[id] || null,
      querySelectorAll: (selector) =>
        selector === ".studio-image-mode-btn[data-image-mode]" ? [creative, pro] : [],
    },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return { context, panel, creative, pro, root, dock, storage, clipInspector };
}

test("color editing mode is a local UI preference only", () => {
  const { context, panel, creative, pro, storage } = modeContext("pro");
  assert.equal(context.readColorModePreference(), "pro");
  context.applyColorModePreference("creative", { persist: true });
  assert.equal(panel.dataset.imageMode, "creative");
  assert.equal(creative.attrs["aria-pressed"], "true");
  assert.equal(pro.attrs["aria-pressed"], "false");
  assert.equal(storage.get("orga-drone.studio.color-mode"), "creative");
  assert.equal(creative.classList.values.has("is-active"), true);
});

test("color editing mode defaults to creative without stored preference", () => {
  const { context } = modeContext(null);
  assert.equal(context.readColorModePreference(), "creative");
});

test("legacy standard and expert preferences map to creative and pro", () => {
  const standard = modeContext("standard");
  assert.equal(standard.context.readColorModePreference(), "creative");
  const expert = modeContext("expert");
  assert.equal(expert.context.readColorModePreference(), "pro");
  expert.context.applyColorModePreference("expert", { persist: true });
  assert.equal(expert.panel.dataset.imageMode, "pro");
  assert.equal(expert.storage.get("orga-drone.studio.color-mode"), "pro");
});

test("mode switch does not call preview or save paths", () => {
  assert.doesNotMatch(source, /applyPreviewGrades|scheduleLutProxyPrepare|fetch\(/);
});

test("template exposes Creative and Pro mode controls", () => {
  const html = fs.readFileSync("src/orga_drone/templates/studio.html", "utf8");
  assert.match(html, /data-image-mode="creative"/);
  assert.match(html, /data-image-mode="pro"/);
  assert.match(html, /studio-image-mode-btn/);
  assert.match(html, /data-quick-look-chip="cinematic"/);
  assert.match(html, /id="studio-color-grade-summary"/);
  assert.doesNotMatch(html, /data-image-mode="standard"/);
  assert.doesNotMatch(html, /data-image-mode="expert"/);
});

test("creative mode CSS hides pro-only color sections", () => {
  const css = fs.readFileSync("src/orga_drone/static/css/app.css", "utf8");
  assert.match(css, /\[data-image-mode="creative"\] #inspector-image-section-hsl/);
  assert.match(css, /\[data-image-mode="creative"\] #inspector-image-section-color-wheels/);
  assert.match(css, /\[data-image-mode="creative"\] #inspector-image-section-advanced/);
  // Scopes dock beside the preview (Pro-only); not an inspector accordion section.
  assert.match(css, /\.studio-preview-scopes/);
  assert.doesNotMatch(css, /\[data-image-mode="creative"\] #inspector-image-section-scopes/);
});

test("mode controls bind only to mode buttons, not containers", () => {
  assert.match(source, /\.studio-image-mode-btn\[data-image-mode\]/);
  assert.doesNotMatch(source, /querySelectorAll\("\[data-image-mode\]"\)/);
  assert.doesNotMatch(source, /root\.dataset\.imageMode/);
  const { context, root, panel } = modeContext("creative");
  context.applyColorModePreference("pro");
  assert.equal(root.dataset.imageMode, undefined);
  assert.equal(panel.dataset.imageMode, "pro");
  assert.equal(panel.attrs, undefined);
});

test("runtime mode stays authoritative when localStorage is unavailable", () => {
  const { context, panel, dock, clipInspector } = modeContext("creative", {
    storageThrows: true,
    imageHidden: false,
    clipHidden: false,
  });
  // Simulate an adjustable clip so the Pro dock can open.
  context.selectedAdjustableClip = () => ({ dataset: { kind: "photo" } });
  context.applyColorModePreference("pro", { persist: true });
  assert.equal(context.currentColorMode(), "pro");
  assert.equal(panel.dataset.imageMode, "pro");
  assert.equal(dock.hidden, false);
  // Re-reading storage alone would hide the dock; runtime mode must win.
  assert.equal(context.readColorModePreference(), "creative");
  context.syncPreviewScopesDock(context.readColorModePreference());
  assert.equal(dock.hidden, true);
  context.syncPreviewScopesDock(context.currentColorMode());
  assert.equal(dock.hidden, false);
  assert.equal(clipInspector.hidden, false);
});

test("scopes dock hides when grade context is not open", () => {
  const { context, dock } = modeContext("pro", {
    imageHidden: false,
    clipHidden: true,
  });
  context.selectedAdjustableClip = () => ({ dataset: { kind: "photo" } });
  context.applyColorModePreference("pro");
  assert.equal(dock.hidden, true);
  const open = modeContext("pro", { imageHidden: false, clipHidden: false });
  open.context.selectedAdjustableClip = () => ({ dataset: { kind: "video" } });
  open.context.applyColorModePreference("pro");
  assert.equal(open.dock.hidden, false);
  open.context.selectedAdjustableClip = () => null;
  open.context.syncPreviewScopesDock(open.context.currentColorMode());
  assert.equal(open.dock.hidden, true);
});
