import { act, renderHook } from "@testing-library/react";
import { molecule, ScopeProvider, useMolecule } from "bunshi/react";
import { atom, createStore, Provider, useAtom } from "jotai";
import penpalUrl from "penpal/dist/penpal.min.js?url";
import React from "react";
import { h, type VNode, type VNodeData } from "snabbdom";
import snabbdomUrl from "snabbdom?url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import type { NPMRegistry } from "../../util/NPMRegistry.ts";
import type {
  GeometryDetail,
  RawCanvasEvent,
} from "../api/_CanvasRPCContract.tsx";
import {
  SnabbdomIframeMolecule,
  SnabbdomIframeScope,
} from "./SnabbdomSanboxedIframeAtom.tsx";

// Serves the iframe's runtime from node_modules so tests never hit the CDN
const registryFor = (urls: Record<string, string>): NPMRegistry => ({
  getPackageJson: () => Promise.reject(new Error("Unused by the canvas")),
  resolvePath: (module) => new URL(urls[module.package]!, location.href).href,
});

const localRegistry = registryFor({ penpal: penpalUrl, snabbdom: snabbdomUrl });

const containers: HTMLElement[] = [];
afterEach(() => containers.splice(0).forEach((el) => el.remove()));

function mountCanvas({
  registry = localRegistry,
  eventTypes = [] as string[],
} = {}) {
  const store = createStore();
  const onEvent = vi.fn<(event: RawCanvasEvent) => void>();
  const onResize = vi.fn<(detail: GeometryDetail) => void>();
  const vnode = atom<VNode>(h("body"));
  const head = atom("");

  const Props = molecule(() => ({
    head,
    vnodeAtom: vnode,
    selector: atom("[raisin-events]"),
    registry: atom(registry),
    eventTypes: atom(new Set(eventTypes)),
    onEvent: atom(null, (_get, _set, event: RawCanvasEvent) => onEvent(event)),
    onResize: atom(null, (_get, _set, detail: GeometryDetail) =>
      onResize(detail),
    ),
  }));

  const wrapper = ({ children }: React.PropsWithChildren) => (
    <Provider store={store}>
      <ScopeProvider scope={SnabbdomIframeScope} value={Props}>
        {children}
      </ScopeProvider>
    </Provider>
  );
  const { result } = renderHook(
    () => useAtom(useMolecule(SnabbdomIframeMolecule)),
    { wrapper },
  );

  const container = document.createElement("div");
  document.body.append(container);
  containers.push(container);

  const state = () => result.current[0];
  const setContainer = (el: HTMLElement | null) =>
    act(() => result.current[1](el));
  const iframe = () => container.querySelector("iframe");
  const frame = () => page.frameLocator(page.elementLocator(iframe()!));
  // The child patches document.body, so roots must be <body> like raisinToSnabbdom's
  const render = (...children: VNode[]) =>
    act(() => store.set(vnode, h("body", {}, children)));
  const setHead = (next: string) => act(() => store.set(head, next));

  return {
    state,
    setContainer,
    container,
    iframe,
    frame,
    render,
    setHead,
    onEvent,
    onResize,
  };
}

const loaded = async (canvas: ReturnType<typeof mountCanvas>) => {
  canvas.setContainer(canvas.container);
  await expect.poll(() => canvas.state().type).toBe("loaded");
};

describe("SnabbdomIframeMolecule", () => {
  it("throws without a SnabbdomIframeScope", () => {
    expect(() =>
      renderHook(() => useMolecule(SnabbdomIframeMolecule)),
    ).toThrowError(/Missing SnabbdomIframeScope/);
  });

  it("stays uninitialized until it has a container", () => {
    const canvas = mountCanvas();

    expect(canvas.state().type).toBe("uninitialized");
    expect(canvas.iframe()).toBeNull();
  });

  it("connects to a script-only sandboxed iframe", async () => {
    const canvas = mountCanvas();

    canvas.setContainer(canvas.container);
    expect(canvas.state().type).toBe("initializing");

    await expect.poll(() => canvas.state().type).toBe("loaded");
    expect(canvas.iframe()?.getAttribute("sandbox")).toBe("allow-scripts");
  });

  it("reports an error when the child runtime never connects", async () => {
    const canvas = mountCanvas({
      registry: registryFor({
        penpal: "/__missing__/penpal.js",
        snabbdom: snabbdomUrl,
      }),
    });

    canvas.setContainer(canvas.container);

    await expect
      .poll(() => canvas.state().type, { timeout: 8_000 })
      .toBe("error");
  }, 10_000);

  // expect.element can't see into the null-origin frame, so the child's geometry report is the oracle
  it("renders the vnode inside the iframe and reports its geometry", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);

    canvas.render(
      h("p", { attrs: { "data-raisin": "hello" } }, "Hello canvas"),
    );

    await vi.waitFor(() =>
      expect(canvas.onResize).toHaveBeenCalledWith(
        expect.objectContaining({
          full: true,
          entries: expect.arrayContaining([
            expect.objectContaining({
              contentRect: expect.objectContaining({
                height: expect.toSatisfy((height: number) => height > 0),
              }),
              target: { attributes: { "data-raisin": "hello" } },
            }),
          ]),
        }),
      ),
    );
  });

  it("reports where empty shadow-DOM slots render", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);

    canvas.render(
      h(
        "x-form",
        {
          attrs: { "data-raisin": "form" },
          shadowContent:
            '<slot name="fields"></slot><slot name="optin"></slot><slot name="terms"></slot><button style="display:block;height:30px">Go</button>',
        } as VNodeData,
        [h("div", { attrs: { slot: "fields", "data-raisin": "field" }, style: { height: "20px" } })],
      ),
    );

    const snapshot = await vi.waitFor(() => {
      const detail = canvas.onResize.mock.calls
        .map(([d]) => d)
        .findLast((d) => d.entries.some((e) => e.slots));
      expect(detail).toBeDefined();
      return detail!;
    });
    const byRaisin = (name: string) =>
      snapshot.entries.find((e) => e.target?.attributes["data-raisin"] === name)!;
    const { fields, optin, terms } = byRaisin("form").slots ?? {};
    const field = byRaisin("field").contentRect;

    // Empty slots skip each other and measure the filled slot by its content
    expect(terms?.prev).toEqual({
      left: field.left,
      top: field.top,
      right: field.right,
      bottom: field.bottom,
    });
    expect(optin).toEqual(terms);
    expect(terms?.next?.top).toBeGreaterThanOrEqual(field.bottom);
    expect(fields).toMatchObject({ prev: undefined, next: terms?.next });
  });

  it("measures text-only slot content when anchoring empty slots", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);

    // `label` renders fallback text; the default slot renders assigned light-DOM text
    canvas.render(
      h(
        "x-btn",
        {
          attrs: { "data-raisin": "btn" },
          shadowContent:
            '<slot name="label">Help text</slot> <slot></slot><slot name="terms"></slot>',
        } as VNodeData,
        ["Click"],
      ),
    );

    const snapshot = await vi.waitFor(() => {
      const detail = canvas.onResize.mock.calls
        .map(([d]) => d)
        .findLast((d) => d.entries.some((e) => e.slots));
      expect(detail).toBeDefined();
      return detail!;
    });
    const { slots } = snapshot.entries.find(
      (e) => e.target?.attributes["data-raisin"] === "btn",
    )!;
    const { "": defaultSlot, terms } = slots ?? {};

    expect(defaultSlot?.prev).toBeDefined();
    expect(terms?.prev?.left).toBeGreaterThan(defaultSlot!.prev!.left);
  });

  it("sees through display: contents wrappers around and between slots", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);

    canvas.render(
      h("x-wrap", {
        attrs: { "data-raisin": "wrap" },
        shadowContent:
          '<div style="display:contents"><slot name="a"></slot></div>' +
          '<div style="display:contents"><div style="height:20px">Content</div></div>' +
          '<slot name="b"></slot><button style="display:block">Go</button>',
      } as VNodeData),
    );

    const snapshot = await vi.waitFor(() => {
      const detail = canvas.onResize.mock.calls
        .map(([d]) => d)
        .findLast((d) => d.entries.some((e) => e.slots));
      expect(detail).toBeDefined();
      return detail!;
    });
    const { a, b } =
      snapshot.entries.find((e) => e.target?.attributes["data-raisin"] === "wrap")!
        .slots ?? {};

    expect(a?.next).toBeDefined();
    expect(b?.prev).toEqual(a?.next);
    expect(b?.next?.top).toBeGreaterThanOrEqual(b!.prev!.bottom);
  });

  const latestSlots = (canvas: ReturnType<typeof mountCanvas>, raisin: string) =>
    vi.waitFor(() => {
      const slots = canvas.onResize.mock.calls
        .flatMap(([d]) => d.entries)
        .filter((e) => e.target?.attributes["data-raisin"] === raisin)
        .at(-1)?.slots;
      expect(slots).toBeDefined();
      return slots!;
    });

  it("reports the flex axis of the slot's flat-tree layout parent", async () => {
    const canvas = mountCanvas();
    // Like mint's <sl-form>: slots are light children of a host that lays them out in its shadow
    canvas.setHead(`<script>
      customElements.define("x-flex", class extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: "open" }).innerHTML =
            '<div style="display:flex;flex-direction:column"><slot></slot></div>';
        }
      });
    </script>`);
    await loaded(canvas);
    canvas.render(
      h("x-host", {
        attrs: { "data-raisin": "host" },
        shadowContent:
          '<div style="display:flex"><button>Go</button><slot name="row"></slot></div>' +
          '<x-flex><button>Go</button><slot name="column"></slot></x-flex>' +
          '<slot name="flow"></slot>',
      } as VNodeData),
    );

    const { row, column, flow } = await latestSlots(canvas, "host");

    expect(row?.axis).toBe("horizontal");
    expect(column?.axis).toBe("vertical");
    expect(flow?.axis).toBeUndefined();
  });

  it("measures a display: contents host through its shadow root", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);
    canvas.render(
      h(
        "x-host",
        {
          attrs: { "data-raisin": "host" },
          shadowContent: '<slot name="a"></slot><slot name="b"></slot>',
        } as VNodeData,
        [
          h("x-contents", {
            attrs: { slot: "a" },
            style: { display: "contents" },
            shadowContent: '<div style="height:20px">Shadow content</div>',
          } as VNodeData),
        ],
      ),
    );

    const { b } = await latestSlots(canvas, "host");

    expect(b?.prev).toBeDefined();
  });

  it("anchors slots named like Object.prototype members", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);
    canvas.render(
      h("x-host", {
        attrs: { "data-raisin": "host" },
        shadowContent:
          '<button>Go</button><slot name="constructor"></slot><slot name="toString"></slot>',
      } as VNodeData),
    );

    const slots = await latestSlots(canvas, "host");

    expect(Object.hasOwn(slots, "constructor")).toBe(true);
    expect(Object.hasOwn(slots, "toString")).toBe(true);
  });

  it("re-measures slots on demand after a fixed-size host hydrates late", async () => {
    const canvas = mountCanvas();
    canvas.setHead(`<script>
      customElements.define("x-late", class extends HTMLElement {
        connectedCallback() {
          setTimeout(() => {
            this.attachShadow({ mode: "open" }).innerHTML =
              '<button>Go</button><slot name="terms"></slot>';
          }, 50);
        }
      });
    </script>`);
    await loaded(canvas);
    canvas.render(
      h("x-late", {
        attrs: { "data-raisin": "late" },
        style: { display: "block", height: "100px" },
      }),
    );
    const lateEntries = () =>
      canvas.onResize.mock.calls
        .flatMap(([d]) => d.entries)
        .filter((e) => e.target?.attributes["data-raisin"] === "late");
    await vi.waitFor(() => expect(lateEntries().length).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 300));

    // Hydration didn't resize the host, so nothing re-reported it
    expect(lateEntries().at(-1)?.slots).toBeUndefined();

    const state = canvas.state();
    if (state.type !== "loaded") throw new Error("canvas not loaded");
    await state.childRpc.measure();

    await vi.waitFor(() =>
      expect(lateEntries().at(-1)?.slots?.["terms"]?.prev).toBeDefined(),
    );
  });

  it("sizes the iframe to the child's content plus 5px", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);

    canvas.render(h("div", { style: { height: "300px" } }));

    await expect.poll(() => canvas.iframe()?.height).toBe("305");
  });

  it("forwards subscribed events only from elements matching the selector", async () => {
    const canvas = mountCanvas({ eventTypes: ["click"] });
    await loaded(canvas);

    canvas.render(
      h("span", "Ignored"),
      h("button", { attrs: { "raisin-events": "", id: "target" } }, [
        h("b", "Nested"),
      ]),
    );

    await canvas.frame().getByText("Ignored").click();
    await canvas.frame().getByText("Nested").click();

    await vi.waitFor(() =>
      expect(canvas.onEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "click",
          target: expect.objectContaining({
            attributes: { "raisin-events": "", id: "target" },
          }),
        }),
      ),
    );
    // RPC messages arrive in order, so a forwarded "Ignored" click would already be here
    expect(canvas.onEvent).toHaveBeenCalledTimes(1);
  });

  it("replaces the iframe when head changes and removes it without a container", async () => {
    const canvas = mountCanvas();
    await loaded(canvas);
    const first = canvas.iframe();

    canvas.setHead('<meta name="rebuild">');

    expect(canvas.container.querySelectorAll("iframe")).toHaveLength(1);
    expect(canvas.iframe()).not.toBe(first);
    await expect.poll(() => canvas.state().type).toBe("loaded");

    canvas.setContainer(null);

    expect(canvas.iframe()).toBeNull();
    expect(canvas.state().type).toBe("uninitialized");
  });
});
