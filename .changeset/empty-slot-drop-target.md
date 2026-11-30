---
"@raisins/react": patch
---

Canvas drag-and-drop now drops into empty shadow-DOM slots where they actually render. Previously an empty slot (e.g. a registration form's `terms` slot) had no geometry and fell back to the top of its parent, so drops landed in whichever filled slot was nearest instead. The canvas iframe now reports each `<slot>`'s rendered neighbours (elements, slotted content and text) on `GeometryEntry.slots`, the drop resolver uses them, including their layout axis, for slots without light-DOM children, and a fresh geometry snapshot is taken when a drag starts.
