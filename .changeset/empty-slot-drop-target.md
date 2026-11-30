---
"@raisins/react": patch
---

Canvas drag-and-drop now drops into empty shadow-DOM slots where they actually render. Previously an empty slot (e.g. a registration form's `terms` slot) had no geometry and fell back to the top of its parent, so drops landed in whichever filled slot was nearest instead. The canvas iframe now reports each `<slot>`'s rendered neighbours on `GeometryEntry.slots`, and the drop resolver uses them for slots without light-DOM children.
