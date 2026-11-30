/* eslint-disable */
/*

Important!

Since this file is used to generate serialized code from this function, it can only import types, not values.

*/
import type PenpalType from 'penpal';
import type * as SnabbdomType from 'snabbdom';
import type { DOMAPI, Module, VNode, VNodeData } from 'snabbdom';
import type {
  ChildRPC,
  GeometryEntry,
  GeometryRect,
  ParentRPC,
  SlotAnchor,
} from '../api/_CanvasRPCContract.tsx';
import type { Props } from './childApiSrc.tsx';

type Snabbdom = typeof SnabbdomType;
type Penpal = typeof PenpalType;

declare let props: Props;
declare let snabbdom: Snabbdom;
declare let Penpal: Penpal;

export const ChildAPIModule: string = function RaisinsChildAPI() {
  let currentNode: VNode | HTMLElement = document.body;
  /**
   * Tracks when a render is active to prevent events mid-render
   */
  let rendering: boolean = false;
  const geometryEvent = 'sq:geometry';

  function isElement(value: any): value is HTMLElement {
    return value instanceof window.HTMLElement;
  }

  function getAttributes(el: HTMLElement) {
    return el.getAttributeNames().reduce((acc, attrName) => {
      return Object.assign({}, acc, {
        [attrName]: el.getAttribute(attrName),
      });
    }, {});
  }

  // @ts-ignore - fails only for build, not local dev
  const resizeObserver = new window.ResizeObserver(
    (entries: ResizeObserverEntry[]) => {
      const elements = entries.map((e) => e.target);
      // ResizeObserver only reports the elements whose size changed; this
      // is a partial delta, not a full snapshot.
      dispatchResize(elements, false);
    }
  );

  function ensureShadow(el: HTMLElement) {
    if (el.shadowRoot === null) {
      el.attachShadow({ mode: 'open' });
    }
    return el.shadowRoot!;
  }

  const shadowDomModule: Module = {
    create: function (_, vNode: VNode) {
      if (isElement(vNode.elm) && vNode.data?.['shadowContent'] !== undefined) {
        ensureShadow(vNode.elm).innerHTML = vNode.data?.['shadowContent'];
      }
    },
    update: function (oldVNode: VNode, vNode: VNode) {
      if (isElement(vNode.elm) && vNode.data?.['shadowContent'] !== undefined) {
        // Will only parse when the string content is different
        if (oldVNode.data?.['shadowContent'] !== vNode.data?.['shadowContent']) {
          ensureShadow(vNode.elm).innerHTML = vNode.data?.['shadowContent'];
        }
      }
    },
  };

  const resizeModule: Module = {
    create: function (empty, next) {
      isElement(next.elm) &&
        !!next.data?.['resizeObserver'] &&
        resizeObserver.observe(next.elm);
    },
    destroy: function (old) {
      isElement(old.elm) && resizeObserver.unobserve(old.elm);
    },
  };

  const xmlnsAttr = 'xmlns';
  const xmlnsNS = 'http://www.w3.org/2000/xmlns/';

  function updateAttrs(oldVnode: VNode, vnode: VNode): void {
    let key: string;
    const elm: Element = vnode.elm as Element;
    let oldAttrs = (oldVnode.data as VNodeData).attrs;
    let attrs = (vnode.data as VNodeData).attrs;

    if (!oldAttrs && !attrs) return;
    if (oldAttrs === attrs) return;
    oldAttrs = oldAttrs || {};
    attrs = attrs || {};

    // update modified attributes, add new attributes
    for (key in attrs) {
      const cur = attrs[key];
      const old = oldAttrs[key];
      if (old !== cur) {
        if (cur === true) {
          elm.setAttribute(key, '');
        } else if (cur === false) {
          elm.removeAttribute(key);
        } else {
          const parts = key.split(':');
          if (parts.length === 1) {
            elm.setAttribute(key, cur as any);
          } else if (parts.length === 2) {
            const ns = parts[0];
            if (ns === xmlnsAttr) {
              elm.setAttributeNS(xmlnsNS, key, cur as any);
            } else {
              const nsUrl = elm.lookupNamespaceURI(ns);
              if (nsUrl === null) {
                // No namespace found. Ignore using validation
                elm.setAttribute(key, cur as any);
              } else {
                elm.setAttributeNS(nsUrl, key, cur as any);
              }
            }
          } else {
            throw new Error(`Invalid attribute "${key}"`);
          }
        }
      }
    }
    // remove removed attributes
    // use `in` operator since the previous `for` iteration uses it (.i.e. add even attributes with undefined value)
    // the other option is to remove all attributes with value == undefined
    for (key in oldAttrs) {
      if (!(key in attrs)) {
        elm.removeAttribute(key);
      }
    }
  }


  type Patch = (
    oldVnode: Element | VNode | DocumentFragment,
    vnode: VNode
  ) => VNode;

  /**
   * Patches template tags correctly. Uses the special `templateContent` data
   * property on VNodes to track state and patch.
   * 
   * See MDN
   *
   * @param patch - the patch function. Useful to support recursive patching of templates within templates without creating new snabbdom downstream config
   */
  function templateModule(patch: ()=>Patch): Module {
    return {
      create: function (_, vNode: VNode) {
        if (isElement(vNode.elm)) {
          const { tagName } = vNode.elm;
          if (
            tagName.toLocaleLowerCase() === "template" &&
            vNode.data?.['templateContent'] !== undefined
          ) {
            // Do fragment patch
            patch()(
              (vNode.elm as HTMLTemplateElement).content,
              vNode.data['templateContent']
            );
          }
        }
      },
      update: function (oldVNode: VNode, vNode: VNode) {
        if (isElement(vNode.elm)) {
          const { tagName } = vNode.elm;
          if (
            tagName.toLocaleLowerCase() === "template" &&
            vNode.data?.['templateContent'] !== undefined
          ) {
            if (oldVNode.data?.['templateContent'] !== vNode.data?.['templateContent']) {
              // Do fragment patch
              patch()(oldVNode.data!['templateContent'], vNode.data['templateContent']);
            }
          }
        }
      }
    };
  }

  const attributesModule: Module = {
    create: updateAttrs,
    update: updateAttrs,
  };

  /**
   * Web components that own their light DOM (e.g. Stencil's non-shadow `<slot>` polyfill)
   * re-parent our nodes, so anchor writes where a node actually lives to avoid `NotFoundError`.
   */
  const relocationTolerantDomApi: DOMAPI = Object.assign(
    {},
    snabbdom.htmlDomApi,
    {
      insertBefore: function (
        parent: Node,
        newNode: Node,
        reference: Node | null
      ) {
        const relocatedParent = reference && reference.parentNode;
        snabbdom.htmlDomApi.insertBefore(
          relocatedParent || parent,
          newNode,
          reference
        );
      },
      removeChild: function (node: Node, child: Node) {
        snabbdom.htmlDomApi.removeChild(child.parentNode || node, child);
      },
    }
  );

  const patch = snabbdom.init([
    // Init patch function with chosen modules
    shadowDomModule,
    resizeModule,
    snabbdom.propsModule,
    snabbdom.classModule,
    attributesModule,
    snabbdom.styleModule,
    snabbdom.datasetModule,
    templateModule(()=>patch)
  ], relocationTolerantDomApi);

  function dispatchResize(elements: Element[], full?: boolean) {
    document.body.dispatchEvent(
      new CustomEvent(geometryEvent, {
        bubbles: true,
        detail: {
          full: !!full,
          entries: elements.map((e) => {
            const mappedEntry: GeometryEntry = {
              contentRect: e.getBoundingClientRect(),
              target: isElement(e)
                ? {
                    attributes: getAttributes(e),
                  }
                : undefined,
            };
            const slots = e.shadowRoot && slotAnchors(e, e.shadowRoot);
            if (slots) mappedEntry.slots = slots;
            return mappedEntry;
          }),
        },
      })
    );
  }

  function toRect(r: DOMRect): GeometryRect {
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  }

  function isContents(el: Element) {
    return window.getComputedStyle(el).display === 'contents';
  }

  /**
   * Rendered box of a node, text via a Range. Box-less elements (slots,
   * `display: contents`) are measured by their rendered children, slots by
   * flattened assigned or fallback nodes. Undefined when nothing renders.
   */
  function renderedRect(node: Node): GeometryRect | undefined {
    if (node instanceof window.Text) {
      if (!node.data.trim()) return undefined;
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects().length
        ? toRect(range.getBoundingClientRect())
        : undefined;
    }
    if (!(node instanceof window.Element)) return undefined;
    if (node.getClientRects().length) return toRect(node.getBoundingClientRect());
    const children =
      node instanceof window.HTMLSlotElement
        ? node.assignedNodes({ flatten: true })
        : isContents(node)
        ? Array.from((node.shadowRoot ?? node).childNodes)
        : [];
    let box: GeometryRect | undefined;
    for (const child of children) {
      const r = renderedRect(child);
      if (!r) continue;
      box = box
        ? {
            left: Math.min(box.left, r.left),
            top: Math.min(box.top, r.top),
            right: Math.max(box.right, r.right),
            bottom: Math.max(box.bottom, r.bottom),
          }
        : r;
    }
    return box;
  }

  /** Nearest rendered sibling, climbing out of `display: contents` parents. */
  function neighbour(slot: Element, dir: 'previousSibling' | 'nextSibling') {
    for (let n: Element | null = slot; n; ) {
      for (let s = n[dir]; s; s = s[dir]) {
        const r = renderedRect(s);
        if (r) return r;
      }
      const parent: Element | null = n.parentElement;
      n = parent && isContents(parent) ? parent : null;
    }
    return undefined;
  }

  /** Parent in the flat (rendered) tree: assigned slot, parent element, or shadow host. */
  function flatParent(node: Element): Element | null {
    if (node.assignedSlot) return node.assignedSlot;
    const parent = node.parentNode;
    if (parent instanceof window.ShadowRoot) return parent.host;
    return parent instanceof window.Element ? parent : null;
  }

  function flexAxis(box: Element): SlotAnchor['axis'] {
    const style = window.getComputedStyle(box);
    if (!style.display.endsWith('flex')) return undefined;
    return style.flexDirection.startsWith('column') ? 'vertical' : 'horizontal';
  }

  function slotAnchors(host: Element, root: ShadowRoot) {
    const slots = root.querySelectorAll('slot');
    if (!slots.length) return undefined;
    const anchors = new Map<string, SlotAnchor>();
    slots.forEach((slot) => {
      const name = slot.getAttribute('name') ?? '';
      if (anchors.has(name)) return;
      // The box that lays the slot out, e.g. inside another host's shadow tree
      let box = flatParent(slot);
      while (box && isContents(box)) box = flatParent(box);
      anchors.set(name, {
        prev: neighbour(slot, 'previousSibling'),
        next: neighbour(slot, 'nextSibling'),
        container: renderedRect(box ?? host),
        axis: box ? flexAxis(box) : undefined,
      });
    });
    return Object.fromEntries(anchors);
  }

  function patchAndCache(next: VNode) {
    rendering = true;
    try {
      // An element means first render, or recovery from a patch that left the DOM stale
      if (isElement(currentNode)) document.body.innerHTML = '';
      patch(currentNode, next);
      currentNode = next;
    } catch (e) {
      currentNode = document.body;
      throw e;
    } finally {
      rendering = false;
    }
  }
  window.addEventListener('DOMContentLoaded', function () {
    const methods: ChildRPC = {
      render(content) {
        try {
          patchAndCache(content);
        } catch (e) {
          document.body.innerHTML = `<div style="color:red; width: 300px; margin: 0 auto;"><b>Canvas Render Error</b><details>${e}</details></div><hr/>`;
          console.error(
            'Canvas render error',
            e,
            'rendering content',
            content,
            'into currentNode',
            currentNode
          );
          throw e;
        } finally {
          dispatchResizeAll();
        }
      },
      measure() {
        dispatchResizeAll();
      },
      /**
       * Sends a message to the child window using the browser's postMessage API.
       * This method is exposed via the ChildRPC contract for parent-child communication,
       * and is intended to be used by the parent to send data to the child in a controlled manner.
       * It differs from direct usage of `window.postMessage` in that it is proxied through the RPC layer,
       * allowing for more structured communication between parent and child frames.
       *
       * @param data - The data to send to the child window.
       * @param targetOrigin - Specifies what the origin of the target window must be for the event to be dispatched.
       */
      postMessage(data, targetOrigin) {
        window.postMessage(data, targetOrigin);
      }
    };
    const myConnection = (window as any).Penpal.connectToParent({
      // Methods child is exposing to parent
      methods,
    });

    myConnection.promise.then(function (parent: ParentRPC) {
      // @ts-ignore - fails only for build, not local dev
      const ro = new window.ResizeObserver(function (
        entries: ResizeObserverEntry[]
      ) {
        // Adds 5 pixels of padding to support hover/selection states
        const height = entries[0].contentRect.height + 5 + '';
        parent.resizeHeight(height);
      });
      ro.observe(document.body);

      document.addEventListener(geometryEvent, (e: Event) =>
        parent.geometry((e as CustomEvent).detail)
      );
      dispatchResizeAll();

      function sendEventToParent(e: Event) {
        if (rendering) return;
        const target = e.target;
        if (!isElement(target)) return;
        let elementTarget: HTMLElement | undefined;
        if (target.matches(props.selector)) {
          elementTarget = target;
        } else {
          const closestParent = target.closest(props.selector);
          if (!isElement(closestParent)) return;
          if (closestParent) {
            elementTarget = closestParent;
          } else {
            elementTarget = undefined;
          }
        }
        parent.event({
          type: e.type,
          target: elementTarget && {
            attributes: getAttributes(elementTarget),
            rect: elementTarget.getBoundingClientRect(),
          },
        });
      }
      // Listen for all event types requested
      props.events.forEach((key) => {
        window.addEventListener(key, sendEventToParent);
      });
    });
  });

  function dispatchResizeAll() {
    // Full document snapshot: signals the parent to replace its cached
    // geometry rather than merge, so stale entries for removed elements
    // (e.g. plop targets after a drag ends) are evicted.
    dispatchResize(Array.from(document.querySelectorAll('*')), true);
  }
}.toString();
