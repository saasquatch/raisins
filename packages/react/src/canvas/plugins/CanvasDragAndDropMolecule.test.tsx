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
        { tagName: "x-check", title: "Check" },
      ],
    },
  ],
};

afterEach(() => vi.unstubAllGlobals());

const box = (top: number, bottom: number): GeometryRect => ({
  left: 0,
  right: 300,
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

// <x-form> renders `fields` at the top and the empty `terms` slot near the bottom.
async function dragCheckOverForm(slots?: Record<string, SlotAnchor>) {
  vi.stubGlobal("fetch", async (url: string) => ({
    json: async () =>
      url.endsWith("package.json") ? { raisins: "raisins.json" } : raisinsJson,
  }));
  const Config = molecule<Partial<RaisinConfig>>(() => ({
    HTMLAtom: atom('<x-form><div slot="fields">Name</div></x-form>'),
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

  const form = result.current.root.children[0] as RaisinElementNode;
  const field = form.children[0] as RaisinElementNode;
  act(() => {
    result.current.setGeometry({
      entries: [
        entry(result.current.getSoul(form).id, box(0, 400), slots),
        entry(result.current.getSoul(field).id, box(10, 50)),
      ],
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
});
