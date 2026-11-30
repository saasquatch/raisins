import type { RaisinElementNode, RaisinNodeWithChildren } from "@raisins/core";
import { act, renderHook, waitFor } from "@testing-library/react";
import { molecule, useMolecule } from "bunshi/react";
import { atom, useAtomValue, useSetAtom } from "jotai";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComponentModelMolecule } from "../../component-metamodel/index.ts";
import type { Module } from "../../component-metamodel/types.ts";
import { CoreMolecule, SoulsMolecule } from "../../core/index.ts";
import {
  type RaisinConfig,
  RaisinsProvider,
} from "../../core/RaisinConfigScope.tsx";
import { DragAndDropMolecule } from "../../core/selection/DragAndDropMolecule.tsx";
import type {
  GeometryEntry,
  GeometryRect,
  SlotAnchor,
} from "../api/_CanvasRPCContract.tsx";
import { CanvasProvider } from "../CanvasScope.tsx";
import { CanvasScopeMolecule } from "../CanvasScopeMolecule.tsx";
import { CanvasDragAndDropMolecule } from "./CanvasDragAndDropMolecule.tsx";

const raisinsJson = {
  modules: [
    {
      tags: [
        {
          tagName: "x-form",
          title: "Form",
          slots: [
            { name: "fields", title: "Fields" },
            { name: "terms", title: "Terms" },
          ],
        },
        {
          tagName: "x-row",
          title: "Row",
          slots: [
            { name: "a", title: "A" },
            { name: "b", title: "B" },
          ],
        },
        { tagName: "x-check", title: "Check" },
      ],
    },
  ],
};

afterEach(() => vi.unstubAllGlobals());

const box = (
  top: number,
  bottom: number,
  left = 0,
  right = 300,
): GeometryRect => ({
  left,
  right,
  top,
  bottom,
});
const entry = (
  soul: string,
  r: GeometryRect,
  slots?: Record<string, SlotAnchor>,
): GeometryEntry => ({
  contentRect: {
    ...r,
    x: r.left,
    y: r.top,
    width: r.right - r.left,
    height: r.bottom - r.top,
  },
  target: { attributes: { "raisins-soul": soul } },
  slots,
});

type Geometry = (
  hosts: RaisinElementNode[],
  soul: (node: RaisinElementNode) => string,
) => GeometryEntry[];

async function dragCheckOver(html: string, geometry: Geometry) {
  vi.stubGlobal("fetch", async (url: string) => ({
    json: async () =>
      url.endsWith("package.json") ? { raisins: "raisins.json" } : raisinsJson,
  }));
  const Config = molecule<Partial<RaisinConfig>>(() => ({
    HTMLAtom: atom(html),
    PackagesAtom: atom<Module[]>([{ package: "x-pkg", version: "1.0.0" }]),
  }));
  const wrapper = ({ children }: React.PropsWithChildren) => (
    <RaisinsProvider molecule={Config}>
      <CanvasProvider>{children}</CanvasProvider>
    </RaisinsProvider>
  );
  const { result } = renderHook(
    () => {
      const { ResolveDropAtom } = useMolecule(CanvasDragAndDropMolecule);
      return {
        resolve: useAtomValue(ResolveDropAtom),
        root: useAtomValue(
          useMolecule(CoreMolecule).RootNodeAtom,
        ) as RaisinNodeWithChildren,
        getSoul: useAtomValue(useMolecule(SoulsMolecule).GetSoulAtom),
        meta: useAtomValue(
          useMolecule(ComponentModelMolecule).ComponentModelAtom,
        ).getComponentMeta,
        setGeometry: useSetAtom(useMolecule(CanvasScopeMolecule).GeometryAtom),
        setDragged: useSetAtom(useMolecule(DragAndDropMolecule).DraggedAtom),
      };
    },
    { wrapper },
  );
  await waitFor(() =>
    expect(result.current.meta("x-form").slots).toHaveLength(2),
  );

  const hosts = result.current.root.children as RaisinElementNode[];
  act(() => {
    result.current.setGeometry({
      entries: geometry(hosts, (n) => result.current.getSoul(n).id),
    });
    result.current.setDragged({
      type: "block",
      block: {
        title: "Check",
        content: { type: "tag", tagName: "x-check", attribs: {}, children: [] },
      },
    });
  });
  return result.current.resolve;
}

// <x-form> renders `fields` at the top and the empty `terms` slot near the bottom.
const dragCheckOverForm = (slots: Record<string, SlotAnchor>) =>
  dragCheckOver(
    '<x-form><div slot="fields">Name</div></x-form>',
    ([form], soul) => [
      entry(soul(form!), box(0, 400), slots),
      entry(soul(form!.children[0] as RaisinElementNode), box(10, 50)),
    ],
  );

describe("CanvasDragAndDropMolecule ResolveDropAtom", () => {
  const slots = {
    fields: { next: box(60, 100), container: box(0, 400) },
    terms: { prev: box(300, 340), next: box(350, 380), container: box(0, 400) },
  };

  it("drops into an empty slot where its shadow tree renders it", async () => {
    const resolve = await dragCheckOverForm(slots);

    expect(resolve(150, 344)).toMatchObject({
      destination: { slot: "terms", idx: 1 },
      label: "Add to Terms",
      line: { y0: 345 },
    });
  });

  it("keeps using light-DOM children for slots that have them", async () => {
    const resolve = await dragCheckOverForm(slots);

    expect(resolve(150, 52)).toMatchObject({ destination: { slot: "fields" } });
  });

  // Shadow row: button | slot a | button | slot b | button, with no light children.
  it("infers a horizontal axis from shadow neighbours", async () => {
    const button = (left: number) => box(0, 40, left, left + 100);
    const row = box(0, 40, 0, 500);
    const resolve = await dragCheckOver("<x-row></x-row>", ([host], soul) => [
      entry(soul(host!), row, {
        a: { prev: button(0), next: button(150), container: row },
        b: { prev: button(150), next: button(300), container: row },
      }),
    ]);

    expect(resolve(275, 20)).toMatchObject({
      destination: { slot: "b" },
      line: { axis: "horizontal", x0: 275 },
    });
    expect(resolve(125, 20)?.destination.slot).toBe("a");
  });

  it("keeps a vertical axis for stacked neighbours of unequal width", async () => {
    const resolve = await dragCheckOverForm({
      ...slots,
      terms: {
        prev: box(300, 340),
        next: box(350, 380, 0, 80),
        container: box(0, 400),
      },
    });

    expect(resolve(150, 52)?.destination.slot).toBe("fields");
    expect(resolve(150, 344)).toMatchObject({
      destination: { slot: "terms" },
      line: { axis: "vertical" },
    });
  });

  // Shadow row: slot a | button | slot b, so each slot has one neighbour.
  it("infers a horizontal axis for slots at the ends of a row", async () => {
    const row = box(0, 40, 0, 500);
    const button = box(0, 40, 100, 200);
    const resolve = await dragCheckOver("<x-row></x-row>", ([host], soul) => [
      entry(soul(host!), row, {
        a: { next: button, container: row },
        b: { prev: button, container: row },
      }),
    ]);

    expect(resolve(210, 10)).toMatchObject({
      destination: { slot: "b" },
      line: { axis: "horizontal", x0: 200 },
    });
    expect(resolve(90, 10)?.destination.slot).toBe("a");
  });

  it("keeps a vertical axis for stacked light-DOM children of unequal width", async () => {
    const resolve = await dragCheckOver(
      '<x-form><div slot="fields">Name</div><div slot="fields">Go</div></x-form>',
      ([form], soul) => [
        entry(soul(form!), box(0, 400)),
        entry(soul(form!.children[0] as RaisinElementNode), box(10, 50)),
        entry(soul(form!.children[1] as RaisinElementNode), box(60, 90, 0, 80)),
      ],
    );

    expect(resolve(150, 55)).toMatchObject({
      destination: { slot: "fields", idx: 1 },
      line: { axis: "vertical", y0: 55 },
    });
  });

  // Copilot's counter-examples to the fill-ratio guess; the iframe-reported flex axis must win.
  it.each([
    {
      layout: "row",
      button: box(40, 60, 100, 200),
      container: box(0, 100),
      axis: "horizontal",
      at: [150, 50],
    },
    {
      layout: "column",
      button: box(0, 40, 0, 100),
      container: box(0, 40, 0, 500),
      axis: "vertical",
      at: [50, 20],
    },
  ] as const)(
    "prefers the reported flex axis in a $layout",
    async ({ button, container, axis, at }) => {
      const resolve = await dragCheckOver("<x-row></x-row>", ([host], soul) => [
        entry(soul(host!), container, {
          a: { next: button, container, axis },
          b: { prev: button, container, axis },
        }),
      ]);

      expect(resolve(at[0], at[1])?.line.axis).toBe(axis);
    },
  );
});
