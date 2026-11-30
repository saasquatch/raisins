# Changelog

## 2.0.1

### Patch Changes

- [#63](https://github.com/saasquatch/raisins/pull/63) [`62311c6`](https://github.com/saasquatch/raisins/commit/62311c64510609ef94f63a8d6cdf6aebfb45bb84) Thanks [@00salmon](https://github.com/00salmon)! - Canvas drag-and-drop now drops into empty shadow-DOM slots where they actually render. Previously an empty slot (e.g. a registration form's `terms` slot) had no geometry and fell back to the top of its parent, so drops landed in whichever filled slot was nearest instead. The canvas iframe now reports each `<slot>`'s rendered neighbours (elements, slotted content, text, `display: contents` wrappers and their shadow roots) and its flat-tree layout parent's flex direction on `GeometryEntry.slots`, the drop resolver uses them, preferring the reported flex direction and otherwise inferring the layout axis from them, for slots without light-DOM children, and a fresh geometry snapshot is taken when a drag starts. Layout-axis detection now uses edge separation, so stacked siblings of unequal width are no longer misread as a horizontal row.

## 2.0.0

### Major Changes

- [#58](https://github.com/saasquatch/raisins/pull/58) [`0b93a75`](https://github.com/saasquatch/raisins/commit/0b93a75df9f92921ba0054938eb7f8b228e00dd0) Thanks [@ashley-osuna](https://github.com/ashley-osuna)! - Publish as an ES module with an `exports` map (built with tsdown); deep imports into `dist/` and `src/` are no longer supported, and `require("@raisins/react")` needs a runtime that supports `require(esm)` (Node 20.19+/22.12+). The `SnabbdomRenderer` and `AttributeTemplateProps` types, previously only reachable through `dist/` paths, are now exported from the package root. Raise the `prosemirror-view` floor to `^1.42.9` to pick up security fixes. Drop the unused `valtio` and `css-tree` dependencies.

### Patch Changes

- Updated dependencies [[`0b93a75`](https://github.com/saasquatch/raisins/commit/0b93a75df9f92921ba0054938eb7f8b228e00dd0), [`d64de29`](https://github.com/saasquatch/raisins/commit/d64de29d8f89dc96e140686da3f83bc54e5df70e)]:
  - @raisins/core@2.0.0
  - @raisins/schema@1.5.0

## 1.8.0

### Minor Changes

- [#51](https://github.com/saasquatch/raisins/pull/51) [`7d51120`](https://github.com/saasquatch/raisins/commit/7d51120f73dd1a3323ef2d9e39f62ba80215a220) Thanks [@00salmon](https://github.com/00salmon)! - Add `registerOnce(owner, register)` to `CanvasScopeMolecule` and use it in the built-in canvas plugins. bunshi re-runs molecule bodies on every lookup, so registering renderers, appenders, HTML and listeners with plain `add` calls stacked a duplicate on every render. Plugins that register from a molecule body should wrap their `add` calls in `registerOnce`, keyed by their own molecule.

## 1.7.3

### Patch Changes

- [#49](https://github.com/saasquatch/raisins/pull/49) [`da67ce9`](https://github.com/saasquatch/raisins/commit/da67ce9420f499a36f908c57e085a26aceea26a7) Thanks [@00salmon](https://github.com/00salmon)! - Remove `@storybook/cli` from runtime `dependencies` (it remains a devDependency). It was never imported at runtime and pulled ~270 packages, including vulnerable `tar`, into every consumer.

## 1.7.2

### Patch Changes

- [#47](https://github.com/saasquatch/raisins/pull/47) [`4fdc5de`](https://github.com/saasquatch/raisins/commit/4fdc5de4577dbee3ac01bb36f6829de71ef5c82e) Thanks [@ashley-osuna](https://github.com/ashley-osuna)! - @raisins/react: Adds `PersistedHtmlAtom`, the html to save or export — the document with per-instance CSS appended as a managed `<style>` node. Read it instead of `HTMLAtom` anywhere html leaves the editor.
  @raisins/core: Escape early `</style>` sequences when serializing `<style>` contents to prevent raw-text HTML injection during HTML round-tripping.

## 1.7.1

### Patch Changes

- [#45](https://github.com/saasquatch/raisins/pull/45) [`0167164`](https://github.com/saasquatch/raisins/commit/0167164563a9045e7e116b109123d4dc61f0d0f1) Thanks [@00salmon](https://github.com/00salmon)! - fix missing export

- Updated dependencies [[`4fdc5de`](https://github.com/saasquatch/raisins/commit/4fdc5de4577dbee3ac01bb36f6829de71ef5c82e)]:
  - @raisins/core@1.4.1

## 1.7.0

### Minor Changes

- [#35](https://github.com/saasquatch/raisins/pull/35) [`ba862bb`](https://github.com/saasquatch/raisins/commit/ba862bbe2257ab5032e4c81a7bafeca5200a0e92) Thanks [@Locrian24](https://github.com/Locrian24)! - @raisins/schema: Add CustomElement.cssParts field and the CssPart type so components can declare the ::part(name) surfaces they expose for styling.

  @raisins/stencil-docs-target: Emit cssParts and cssProperties from Stencil's @csspart / @cssprop JSDoc tags when converting component docs.

  @raisins/core: Add scopeStylesheet(), which rewrites :host, :host(<sel>), ::part(name), bare selectors a stylesheet applies only to a scoped element. Also add an optional cloneNode argument to htmlUtil.duplicate() so callers can customize cloned nodes (e.g., assign new ids).

  @raisins/react: Add CssEditingMolecule, StyleMolecule + StylePanel (per-:host and per-::part section editors), and DocumentCssMolecule + DocumentCssEditor for page-wide CSS.

### Patch Changes

- Updated dependencies [[`ba862bb`](https://github.com/saasquatch/raisins/commit/ba862bbe2257ab5032e4c81a7bafeca5200a0e92)]:
  - @raisins/schema@1.4.0
  - @raisins/core@1.4.0

## 1.6.1

### Patch Changes

- [#42](https://github.com/saasquatch/raisins/pull/42) [`57c9b2a`](https://github.com/saasquatch/raisins/commit/57c9b2a67e911ea7e2bbf9fba683e80d63809047) Thanks [@AndiLuo](https://github.com/AndiLuo)! - Fix ProseEditor selecting all text upon second keystroke

## 1.6.0

### Minor Changes

- [#36](https://github.com/saasquatch/raisins/pull/36) [`85ee1e7`](https://github.com/saasquatch/raisins/commit/85ee1e71537a79cf55838b22b43165a28fe6beac) Thanks [@copilot-swe-agent](https://github.com/apps/copilot-swe-agent)! - Add native HTML drag-and-drop as a first-class alternative to click-based pick-and-plop.

  - New `DragAndDropMolecule` (`DraggedAtom`, `DraggedNodeAtom`, `DraggedContentAtom`,
    `DraggingIsActive`, `LastHoveredPlopAtom`, `DropNodeInSlotAtom`, `TryCommitLastHoveredAtom`).
  - New `drag-and-drop` entrypoint: `useDragBlock`, `useDragNode`, `useDragSelectedNode`,
    `useDropTarget` and the `DragHandle` drag-source primitive.
  - New `CanvasDragAndDropMolecule` with `CanvasDragDropWrapper` / `useCanvasDragDrop`, which resolve
    drops from parent-side geometry so the sandboxed canvas iframe never has to receive drag events,
    and render a container highlight, insertion line and action pill.
  - New `CanvasConfig.CustomPlopContainersAtom` for containers that lay out their own plop targets
    (e.g. tables rendering targets as column headers).
  - `NodeMolecule.canPlopHereAtom` now validates against the dragged _or_ picked candidate, via the
    new `PickAndPlopMolecule.PickedContentAtom`.
  - Fix `NotFoundError` from snabbdom when non-shadow web components relocate their light-DOM
    children: the canvas now patches through a relocation-tolerant `DOMAPI`.
  - Fix stale parent-side geometry: full snapshots (`GeometryDetail.full`) replace the cache instead
    of merging, so removed plop targets are evicted.
  - Picked/dragged node paths now resolve leniently, so a dangling path after a document update
    yields `undefined` rather than throwing.

### Patch Changes

- Updated dependencies [[`85ee1e7`](https://github.com/saasquatch/raisins/commit/85ee1e71537a79cf55838b22b43165a28fe6beac)]:
  - @raisins/core@1.3.0

## 1.5.1

### Patch Changes

- Updated dependencies [[`c9dcffc`](https://github.com/saasquatch/raisins/commit/c9dcffce45b6ab34f3816782890e672c66db4520)]:
  - @raisins/schema@1.3.0
  - @raisins/core@1.2.1

## 1.5.0

### Minor Changes

- [#38](https://github.com/saasquatch/raisins/pull/38) [`7d6a345`](https://github.com/saasquatch/raisins/commit/7d6a345a9ef711ff45ef8ed3378c80c62c7f6d00) Thanks [@ashley-osuna](https://github.com/ashley-osuna)! - Add parse error reporting for malformed CSS and harden rendering against invalid style serialization.

  `@raisins/core` now exposes `parseWithErrors()` and parse error types so callers can inspect recoverable CSS parse issues found in `style` attributes and `<style>` tags.

  `@raisins/react` now surfaces those parse errors in the node error stack and avoids crashing canvas rendering when style serialization fails.

### Patch Changes

- Updated dependencies [[`7d6a345`](https://github.com/saasquatch/raisins/commit/7d6a345a9ef711ff45ef8ed3378c80c62c7f6d00)]:
  - @raisins/core@1.2.0

## 1.4.2

### Patch Changes

- [#33](https://github.com/saasquatch/raisins/pull/33) [`91c7885`](https://github.com/saasquatch/raisins/commit/91c7885a435aa316d25062e0e1f34f469dcb67f7) Thanks [@00salmon](https://github.com/00salmon)! - Added new @requiredFlavor jsdoc to stencil-docs-target and schema

- Updated dependencies [[`91c7885`](https://github.com/saasquatch/raisins/commit/91c7885a435aa316d25062e0e1f34f469dcb67f7)]:
  - @raisins/schema@1.2.1
  - @raisins/core@1.1.7

## 1.4.1

### Patch Changes

- [#31](https://github.com/saasquatch/raisins/pull/31) [`b159852`](https://github.com/saasquatch/raisins/commit/b1598521bf2e628438bb81c099ca9af5657fa936) Thanks [@Locrian24](https://github.com/Locrian24)! - Remove grey iframe canvas background

## 1.4.0

### Minor Changes

- [#28](https://github.com/saasquatch/raisins/pull/28) [`df59327`](https://github.com/saasquatch/raisins/commit/df59327345c57e7b6ca0a41a25b566d5e66bf8a0) Thanks [@Locrian24](https://github.com/Locrian24)! - Add support for component states as well as various updates to support states in the raisins editor

### Patch Changes

- [#28](https://github.com/saasquatch/raisins/pull/28) [`df59327`](https://github.com/saasquatch/raisins/commit/df59327345c57e7b6ca0a41a25b566d5e66bf8a0) Thanks [@Locrian24](https://github.com/Locrian24)! - export NodeScope

- Updated dependencies [[`df59327`](https://github.com/saasquatch/raisins/commit/df59327345c57e7b6ca0a41a25b566d5e66bf8a0)]:
  - @raisins/schema@1.2.0
  - @raisins/core@1.1.6

## 1.3.2

### Patch Changes

- [#26](https://github.com/saasquatch/raisins/pull/26) [`ca29df3`](https://github.com/saasquatch/raisins/commit/ca29df3c84f5445392c5337e82f31fd174726642) Thanks [@00salmon](https://github.com/00salmon)! - bump prosemirror package versions and remove global whitespace cleanup to prevent issues editing text nodes

## 1.3.1

### Patch Changes

- [#24](https://github.com/saasquatch/raisins/pull/24) [`c446297`](https://github.com/saasquatch/raisins/commit/c4462972a42b401ca313ca6b63e9ee34b610084d) Thanks [@00salmon](https://github.com/00salmon)! - Includes example group with example blocks to allow examples that don't have the component as the wrapper to be properly grouped

- Updated dependencies [[`c446297`](https://github.com/saasquatch/raisins/commit/c4462972a42b401ca313ca6b63e9ee34b610084d)]:
  - @raisins/schema@1.1.1
  - @raisins/core@1.1.5

## 1.3.0

### Minor Changes

- [#22](https://github.com/saasquatch/raisins/pull/22) [`73055b5`](https://github.com/saasquatch/raisins/commit/73055b55358484803dc00e9e0d1ca6d33220befd) Thanks [@00salmon](https://github.com/00salmon)! - Bump raisins to support React 18

## 1.2.2

### Patch Changes

- [#20](https://github.com/saasquatch/raisins/pull/20) [`77e9ad0`](https://github.com/saasquatch/raisins/commit/77e9ad0b6504f901164e6c8aaa99ebe62bdcf6e5) Thanks [@00salmon](https://github.com/00salmon)! - increased penpal connection timeout

## 1.2.1

### Patch Changes

- [#17](https://github.com/saasquatch/raisins/pull/17) [`f6e0c9d`](https://github.com/saasquatch/raisins/commit/f6e0c9d6db2bc0296358067dd84574ffbfc45afb) Thanks [@Locrian24](https://github.com/Locrian24)! - Regress to bunshi@2.0.2

- Updated dependencies [[`cae0203`](https://github.com/saasquatch/raisins/commit/cae02034bca4a139c761d876d2da22ac42564857)]:
  - @raisins/schema@1.1.0
  - @raisins/core@1.1.4

## 1.2.0

### Minor Changes

- [#11](https://github.com/saasquatch/raisins/pull/11) [`efa536a`](https://github.com/saasquatch/raisins/commit/efa536a26add2b4e10df15a57cfb0a58eb98f7bb) Thanks [@loganvolkers](https://github.com/loganvolkers)! - Upgrade to Bunshi 2.1

### Patch Changes

- Updated dependencies [[`dc9ac7e`](https://github.com/saasquatch/raisins/commit/dc9ac7ef9919bd1e7744ac6deb840589158749ed)]:
  - @raisins/core@1.1.3

## [1.1.5] - 2024-01-18

### Updated

- Bumped version of @raisins/core to `1.1.2`

## [1.1.4] - 2024-01-03

### Changed

- Updated default colors to more up to date design standard
- replaced usage of jotai-molecules with bunshi

## [1.1.3] - 2023-09-07

### Changed

- Updated default colors to new design standard

## [1.1.2] - 2023-05-16

### Changed

- Template tags now properly supported in raisins editors

## [1.1.1] - 2023-04-20

### Changed

- Updated license copyright to be in line with SaaSquatch open-source policy.

## [1.1.0] - 2022-07-21

### Updated

- Plop targets are now generated within the root
  - Extra margin was added to root plop targets to prevent them from getting cut off in the canvas
- New hook exported: `modulesToDetails`
  - Retrieves data from an npm package's `package.json` when given a `Module`

### Fixed

- Blocks that are moved into a named slot inherit the slot name so they are properly rendered
- all packages are loaded with `fast.ssqt.io/npm` instead of `unpkg.com` to prevent occasional loading issues

## [1.0.1] - 2022-06-16

- New version of `@raisins/core` dependency to fix safari regex bug

## [1.0.0] - 2022-06-09

### Added

- Initial release of raisins editor

- Controllers

  - `AttributesController`
  - `BasicCanvasController`
  - `CanvasController`
  - `SelectedNodeController`
  - `SelectedNodeRichTextEditor`
  - `NodeChildrenEditor`
  - `SlotChildrenController`
  - `ChildrenEditorForAtoms`
  - `ProseEditor`

- Hooks

  - `useHotkeys`

- Molecules

  - `AttributeMolecule`
  - `AttributeScopeMolecule`
  - `AttributesMolecule`
  - `CanvasConfigMolecule`
  - `CanvasScopeMolecule`
  - `ComponentModelMolecule`
  - `CoreMolecule`
  - `EditMolecule`
  - `EditSelectedMolecule`
  - `HistoryMolecule`
  - `ConfigMolecule`
  - `SoulsMolecule`
  - `HoveredNodeMolecule`
  - `PickAndPlopMolecule`
  - `SelectedNodeMolecule`
  - `HotkeysMolecule`
  - `NodeMolecule`
  - `NodeScopeMolecule`
  - `SlotScopeMolecule`
  - `SlotMolecule`
  - `ProseEditorStateMolecule`
  - `ProseToggleMarkMolecule`
  - `RichTextMolecule`

- Providers
  - `AttributeProvider`
  - `CanvasProvider`
  - `ConfigScopeProvider`
  - `RaisinsProvider`
  - `NodeScopeProvider`
  - `SlotScopeProvider`
  - `ProseEditorScopeProvider`

[1.1.5]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.5
[1.1.4]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.4
[1.1.3]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.3
[1.1.2]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.2
[1.1.1]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.1
[1.1.0]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.1.0
[1.0.1]: https://github.com/saasquatch/raisins/compare/react@1.0.0...react@1.0.1
[1.0.0]: https://github.com/saasquatch/raisins/releases/tag/react@1.0.0
