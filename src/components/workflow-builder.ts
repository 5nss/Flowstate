import hostStyles from '../styles/host.css?inline';
import litegraphStyles from 'litegraph.js/css/litegraph.css?inline';
import { LiteGraph, LGraph, LGraphCanvas } from 'litegraph.js';
import { C1XBaseNode } from './c1x-base-node';
import { formsCycle } from '../utils/dfs';

LiteGraph.registerNodeType('c1x/draftable_node', C1XBaseNode as any);

export class WorkflowBuilder extends HTMLElement {
  private payload: any = { nodes: [] };
  private deployButton: HTMLButtonElement | null = null;
  private graph: any = null;
  private canvasInstance: any = null;
  private resizeObserver: ResizeObserver | null = null;
  private activeNodeId: number | null = null;
  private toastTimeout: any = null;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  static get observedAttributes() {
    return ['data-payload'];
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'data-payload' && oldValue !== newValue) {
      try {
        this.payload = JSON.parse(newValue);
        this.render();
      } catch (e) {
        console.error('[C1X Workflow Builder] Invalid data-payload JSON:', e);
        this.payload = { nodes: [], error: true };
        this.render();
      }
    }
  }

  connectedCallback() {
    this.render();
    setTimeout(() => {
      this.runDebugCycleTest();
    }, 1000);
  }

  private debugLog(msg: string, ...args: any[]) {
    try {
      const safeArgs = args.map(a => {
        if (a && typeof a === 'object') {
          return {
             type: a.type,
             has_connected: a.has_connected,
             link_id: a.link_info?.id,
             origin: a.link_info?.origin_id,
             target: a.link_info?.target_id,
             slot: a.link_info?.origin_slot
          };
        }
        return a;
      });
      console.log('[DEBUG-TEST]', msg, ...safeArgs);
      let div = document.getElementById('debug-cycles');
      if (!div) {
        div = document.createElement('div');
        div.id = 'debug-cycles';
        div.style.position = 'fixed';
        div.style.bottom = '0';
        div.style.left = '0';
        div.style.background = 'white';
        div.style.zIndex = '9999';
        div.style.whiteSpace = 'pre';
        document.body.appendChild(div);
      }
      div.innerHTML += msg + ' ' + JSON.stringify(safeArgs) + '\\n';
    } catch (e) {
      console.error(e);
    }
  }

  private runDebugCycleTest() {
    if (!this.graph) return;
    this.debugLog('Starting test');
    const n1 = (LiteGraph as any).createNode('c1x/draftable_node');
    const n2 = (LiteGraph as any).createNode('c1x/draftable_node');
    this.graph.add(n1);
    this.graph.add(n2);
    
    this.debugLog('Connecting n1 -> n2');
    n1.connect(0, n2, 0);
    this.graph.runStep(1); // Force update

    this.debugLog('Connecting n2 -> n1 (Expect cycle)');
    n2.connect(0, n1, 0);
    this.graph.runStep(1); // Force update
    
    this.debugLog('Test finished. Toast classes:', this.shadowRoot?.getElementById('c1x-toast')?.className);
  }

  disconnectedCallback() {
    if (this.deployButton) {
      this.deployButton.removeEventListener('click', this.handleDeploy);
    }
    if (this.graph) {
      this.graph.stop();
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  private handleDeploy = () => {
    const event = new CustomEvent('c1x-deploy', {
      detail: { ...this.payload, graphState: this.graph?.serialize() || {} },
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(event);
  };

  private render() {
    if (!this.shadowRoot) return;

    const hasError = this.payload?.error;
    const nodeCount = this.payload?.nodes?.length || 0;

    if (!this.shadowRoot.innerHTML) {
      this.shadowRoot.innerHTML = `
        <style>${litegraphStyles}</style>
        <style>${hostStyles}</style>
        <div class="c1x-builder-container">
          <div class="c1x-header">
            <div>
              <strong>Flow Workspace</strong>
              <span style="margin-left:8px;font-size:0.875rem;color:#64748b;" id="node-count">
                Nodes Loaded: ${hasError ? 'Error parsing payload' : nodeCount}
              </span>
            </div>
            <div>
              <button id="btn-add-node" class="c1x-btn-secondary" style="margin-right: 8px; font-weight: 600;">+ Add Node</button>
              <button class="c1x-deploy-button">Deploy</button>
            </div>
          </div>
          <div class="c1x-canvas-area">
            <canvas id="flow-canvas"></canvas>
          </div>
          
          <dialog id="config-modal" class="c1x-modal">
            <div class="c1x-modal-header">Configure Node</div>
            <div class="c1x-modal-body">
              <label>Segment Name (or properties):</label>
              <input type="text" id="config-input" placeholder="e.g. VIP Customers"/>
            </div>
            <div class="c1x-modal-footer">
              <button id="btn-cancel" class="c1x-btn-secondary">Cancel</button>
              <button id="btn-save" class="c1x-deploy-button">Save</button>
            </div>
          </dialog>
          
          <div id="c1x-toast" class="c1x-toast"></div>
        </div>
      `;

      this.deployButton = this.shadowRoot.querySelector('.c1x-deploy-button');
      if (this.deployButton) {
        this.deployButton.addEventListener('click', this.handleDeploy);
      }

      const btnAddNode = this.shadowRoot.querySelector('#btn-add-node');
      if (btnAddNode) {
        btnAddNode.addEventListener('click', () => {
          if (this.graph) {
            // @ts-ignore
            const node = LiteGraph.createNode('c1x/draftable_node');
            // Offset positioning for testing
            node.pos = [150 + Math.random() * 50, 150 + Math.random() * 50];
            this.graph.add(node);
          }
        });
      }

      const btnSave = this.shadowRoot.querySelector('#btn-save');
      if (btnSave) btnSave.addEventListener('click', () => this.closeModal(true));
      
      const btnCancel = this.shadowRoot.querySelector('#btn-cancel');
      if (btnCancel) btnCancel.addEventListener('click', () => this.closeModal(false));
      
      this.initLiteGraph();
    } else {
      const countEl = this.shadowRoot.getElementById('node-count');
      if (countEl) countEl.textContent = `Nodes Loaded: ${hasError ? 'Error parsing payload' : nodeCount}`;
    }

    if (this.deployButton) {
      if (hasError) {
        this.deployButton.disabled = true;
        this.deployButton.style.opacity = '0.5';
        this.deployButton.style.cursor = 'not-allowed';
      } else {
        this.deployButton.disabled = false;
        this.deployButton.style.opacity = '1';
        this.deployButton.style.cursor = 'pointer';
      }
    }
  }

  private initLiteGraph() {
    if (!this.shadowRoot) return;
    const canvasEl = this.shadowRoot.getElementById('flow-canvas') as HTMLCanvasElement;
    
    if (canvasEl && !this.graph) {
      this.graph = new LGraph();
      this.canvasInstance = new LGraphCanvas(canvasEl, this.graph, { skip_render: false });
      
      this.graph.start();

      this.resizeObserver = new ResizeObserver(() => {
        const parent = canvasEl.parentElement;
        if (parent && this.canvasInstance) {
           this.canvasInstance.resize(parent.clientWidth, parent.clientHeight);
        }
      });
      this.resizeObserver.observe(canvasEl.parentElement!);

      canvasEl.addEventListener('c1x-node-added', ((e: CustomEvent) => {
        this.openModal(e.detail.nodeId);
      }) as EventListener);

      // Hook real-time cycle detection
      this.graph.onNodeConnectionChange = (
        type: number,
        _node: any,
        _slot: number,
        has_connected: boolean,
        link_info: any
      ) => {
        this.debugLog('onNodeConnectionChange fired', { type, has_connected, link_info });
        if (has_connected && type === LiteGraph.OUTPUT && link_info) {
          this.debugLog('Triggering validateGraphForCycles');
          this.validateGraphForCycles(link_info);
        }
      };
    }
  }

  private validateGraphForCycles(newLink: any) {
    if (!this.graph) return;

    const adjList: Record<number, number[]> = {};
    for (const linkId in this.graph.links) {
      if (String(linkId) === String(newLink.id)) continue;
      
      const link = this.graph.links[linkId];
      if (link) {
        if (!adjList[link.origin_id]) adjList[link.origin_id] = [];
        adjList[link.origin_id].push(link.target_id);
      }
    }

    this.debugLog('adjList built', adjList);
    const hasCycle = formsCycle(adjList, newLink.origin_id, newLink.target_id);
    this.debugLog('formsCycle result:', hasCycle, newLink.origin_id, newLink.target_id);
    if (hasCycle) {
      this.debugLog('CYCLE DETECTED, DISCONNECTING');
      const originNode = this.graph.getNodeById(newLink.origin_id);
      if (originNode) {
        originNode.disconnectOutput(newLink.origin_slot);
        this.showToast("Circular loops are forbidden in Flow campaigns.");
      }
    }
  }

  private showToast(message: string) {
    if (!this.shadowRoot) return;
    const toast = this.shadowRoot.getElementById('c1x-toast');
    if (toast) {
      toast.textContent = message;
      toast.classList.add('show');
      
      if (this.toastTimeout) clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
      }, 3000);
    }
  }

  private openModal(nodeId: number) {
    if (!this.shadowRoot) return;
    this.activeNodeId = nodeId;
    const modal = this.shadowRoot.getElementById('config-modal') as HTMLDialogElement;
    const input = this.shadowRoot.getElementById('config-input') as HTMLInputElement;
    if (modal) {
      if (input) input.value = '';
      modal.showModal();
    }
  }

  private closeModal(save: boolean) {
    if (!this.shadowRoot) return;
    const modal = this.shadowRoot.getElementById('config-modal') as HTMLDialogElement;
    if (modal) modal.close();
    
    if (save && this.activeNodeId !== null && this.graph) {
      const node = this.graph.getNodeById(this.activeNodeId) as any;
      if (node) {
        node.properties.configured = true;
        const input = this.shadowRoot.getElementById('config-input') as HTMLInputElement;
        if (input && input.value.trim() !== '') {
          node.properties.segmentName = input.value;
          node.title = input.value;
        }
        node.setDirtyCanvas(true, true);
      }
    }
    this.activeNodeId = null;
  }
}

