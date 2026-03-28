# Flow Workflow Builder - Agent Handoff Document

**Welcome, next agent!** Read this document carefully before resuming work. You are tasked with completing a framework-agnostic Workflow Builder UI library using LiteGraph.js, Vanilla TypeScript, and native Web Components (Shadow DOM).

## 1. Project Overview & Architecture
*   **Tech Stack:** TypeScript, Vite, LiteGraph.js (no React/Angular/Vue).
*   **Core Paradigm:** The entire application is a custom Web Component (`<c1x-workflow-builder>`) with a strictly closed/isolated Shadow DOM.
*   **Encapsulation:** "Zero style leakage." `litegraph.css` and custom `host.css` are injected directly into the Shadow Root.
*   **File Structure:**
    *   `src/components/workflow-builder.ts` -> The main Web Component handling the native HTML header, modal, and LiteGraph wrapper.
    *   `src/components/c1x-base-node.ts` -> The custom LiteGraph Node constructor.
    *   `src/utils/dfs.ts` -> Pure Math utility for finding cycles in a Directed Graph.
    *   `src/styles/host.css` -> The Shadow DOM styling.

## 2. Current State (Epics 1-4)
The foundation is highly stable:
*   The Shadow DOM and Canvas `ResizeObserver` work perfectly.
*   **Epic 3 Workaround:** LiteGraph's internal Context Menus fail to render inside Shadow DOMs due to global coordinate limitations. **Do NOT try to fix LiteGraph's ContextMenu.** We bypassed this by adding a native `+ Add Node` HTML button to the component header which safely drops custom `c1x/draftable_node` instances onto the canvas.
*   **Constructor Pattern:** Do NOT use ES6 `class C1XNode extends LGraphNode`. It causes fatal crashes in Vite dev servers. We refactored `c1x-base-node.ts` to use Vanilla JS constructor functions + Prototype chaining (`Object.create(LGraphNode.prototype)`). Keep this pattern!

## 3. Immediate Action Item: Fix Epic 4 (Cycle Detection Bug)
**Status:** The user reported that when they dragged a connection to create a Circular Loop, the wire snapped successfully into place and no Error Toast appeared. The cycle prevention failed silently.
**Your Mission:** 
1. Open `src/components/workflow-builder.ts` and inspect the `this.graph.onNodeConnectionChange` hook.
2. The hook listens for: `(type, _node, _slot, has_connected, link_info)`.
3. LiteGraph's event dispatch arguments may have mutated, `link_info` might be undefined, or the callback might fire *before* `graph.links` is fully populated.
4. Debug the DFS pathfinding integration safely. Ensure the `hasPath` utility in `dfs.ts` is receiving the correct `adjList`.

## 4. Remaining Roadmap (Deferred Work)
Once the cycle detection bug is definitively fixed, execute the final two Epics:

### Epic 5: The Campaign Catalog
Build the specific themed nodes based on the `C1XBaseNode` parent. 
*   **Audience:** Starts the graph (outputs only).
*   **Wait:** Pauses execution (1 in, 1 out).
*   **Action:** Executes a task (1 in, 1 out).
*   **Split:** Branches logic (1 in, 2+ outs).
*   **AI:** Dynamic outputs.
*(Reference PRD/Epics in `_bmad-output/planning-artifacts/epics.md` for exact coloring and slot constraints).*

### Epic 6: Deployment & Handover
*   Intercept the click on the `<button class="c1x-deploy-button">` in the Shadow DOM Header.
*   Call `this.graph.serialize()` to extract the LiteGraph representation.
*   Transform that representation into a clean, platform-agnostic JSON format.
*   Dispatch a `c1x-deploy` CustomEvent to output the JSON payload.

## 5. Startup Commands
*   Run the harness: `npm run dev`
*   Verify types: `npm run build`
