# Project Context: Flow Workflow Builder

## 🎯 Overview
**Flow** is a high-performance, framework-agnostic Workflow Builder UI library designed for professional campaign orchestration. It is built as a self-contained Web Component that can be dropped into any host (React, Angular, or Legacy JS) with zero side effects.

## 🛠 Tech Stack & Constraints
- **Core:** Vanilla TypeScript + Vite.
- **Engine:** `litegraph.js` (Canvas-based graph engine).
- **Encapsulation:** Native **Shadow DOM** (Closed/Isolated).
- **Styling:** CSS is injected via Vite `?inline` imports directly into the Shadow Root to prevent global leakage.

## 🏗 Architectural Mandates (CRITICAL)
1. **ESM Class Warning:** `litegraph.js` has a factory system that conflicts with ES6 `class extends`. **NEVER** use `class C1XNode extends LGraphNode`. Use Vanilla JS constructor functions and `Object.create(LGraphNode.prototype)` for all node implementations.
2. **Context Menu Shadow DOM Bug:** LiteGraph's context menus cannot calculate positions inside a Shadow DOM. Do not try to "fix" this. Use native HTML buttons in the `<c1x-workflow-builder>` header to trigger node addition and other actions.
3. **Data Bridge:** 
   - **Inbound:** Use `data-payload` attribute on the custom element.
   - **Outbound:** Dispatch a `c1x-deploy` CustomEvent containing the serialized JSON DAG.

## 📈 Current Project State
- **Epic 1 (Secure Sandbox):** COMPLETED. Shadow DOM isolation is rock solid.
- **Epic 2 (Interactive Canvas):** COMPLETED. LiteGraph is integrated with a scaling `ResizeObserver`.
- **Epic 3 (Assembly Line):** COMPLETED. Custom `C1XBaseNode` with "Draft" visual state (amber dashed border) and HTML5 `<dialog>` config modal is functional.
- **Epic 4 (Infallible Orchestration):** IN PROGRESS. DFS Cycle detection logic is written in `src/utils/dfs.ts` but the hook in `workflow-builder.ts` currently fails to block loops silently. **This is the primary bug to fix.**
- **Epic 5 (Catalog):** PENDING. Audience, Wait, Action, Split, and AI nodes need to be defined.
- **Epic 6 (Export):** PENDING. Serialization pipeline to platform-agnostic JSON.

## 🚀 Development
- `npm run dev`: Starts the host simulator (Vite).
- `npm run build`: Compiles for production (Strict TS checking).
