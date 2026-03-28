import hostStyles from '../styles/host.css?inline';
import litegraphStyles from 'litegraph.js/css/litegraph.css?inline';
import { LiteGraph, LGraph, LGraphCanvas } from 'litegraph.js';
import { C1XBaseNode } from './c1x-base-node';
import './c1x-catalog-nodes';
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
    if (!this.graph) return;
    
    const rawData = this.graph.serialize();
    
    // Transform LiteGraph output into a clean, platform-agnostic format
    const cleanNodes = (rawData.nodes || []).map((n: any) => ({
      id: n.id,
      type: n.type.replace('c1x/', ''),
      title: n.title,
      properties: n.properties || {}
    }));

    // LiteGraph links are arrays: [id, origin_id, origin_slot, target_id, target_slot, type]
    const cleanConnections = (rawData.links || []).map((l: any[]) => ({
      id: l[0],
      sourceNodeId: l[1],
      sourceSlot: l[2],
      targetNodeId: l[3],
      targetSlot: l[4]
    }));

    const platformAgnosticPayload = {
      campaignId: this.payload?.campaignId || 'draft',
      nodes: cleanNodes,
      connections: cleanConnections
    };

    const event = new CustomEvent('c1x-deploy', {
      detail: platformAgnosticPayload,
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(event);
    
    // Also log it so its visible in the console during dev
    console.log('[Deploy Target] Clean Payload:', platformAgnosticPayload);
    this.showToast("\u2705 Workflow deployed successfully!", 'success');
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
            <div style="display: flex; gap: 8px; align-items: center;">
              <select id="node-type-select" class="c1x-select">
                <optgroup label="Standard Elements">
                  <option value="c1x/audience">Audience</option>
                  <option value="c1x/wait">Wait Delay</option>
                  <option value="c1x/action">Action Task</option>
                  <option value="c1x/split">Split Condition</option>
                  <option value="c1x/ai">AI Generation</option>
                </optgroup>
                <optgroup label="Advanced Integrations">
                  <option value="c1x/at_risk_warning">At-Risk Warning</option>
                  <option value="c1x/smart_channel">Smart Channel Pivot</option>
                  <option value="c1x/audience_growth">Audience Growth</option>
                  <option value="c1x/auto_testing">Auto A/B/n Testing</option>
                  <option value="c1x/competitor_detector">Competitor Detector</option>
                  <option value="c1x/reply_handler">Reply Handler</option>
                  <option value="c1x/payment_trigger">Payment Auto Trigger</option>
                </optgroup>
              </select>
              <button id="btn-add-selected-node" class="c1x-btn-secondary" style="font-weight: 600;">+ Add Node</button>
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

      const btnAddSelected = this.shadowRoot.querySelector('#btn-add-selected-node');
      const selectMenu = this.shadowRoot.querySelector('#node-type-select') as HTMLSelectElement;

      if (btnAddSelected && selectMenu) {
        btnAddSelected.addEventListener('click', () => {
          if (this.graph) {
            const nodeType = selectMenu.value;
            // @ts-ignore
            const node = LiteGraph.createNode(nodeType);
            if (node) {
              node.pos = [150 + Math.random() * 50, 150 + Math.random() * 50];
              this.graph.add(node);
            }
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
        source_node: any,
        source_slot: number,
        target_node?: any,
        _target_slot?: number
      ) => {
        if (type === LiteGraph.OUTPUT && target_node) {
          
          if (!source_node.properties?.configured || !target_node.properties?.configured) {
            source_node.disconnectOutput(source_slot);
            this.showToast("⚠ Nodes must be configured before connecting.", 'warning');
            return;
          }

          this.validateGraphForCycles(source_node.id, target_node.id, source_slot);
        }
      };
    }
  }

  private validateGraphForCycles(sourceNodeId: number, targetNodeId: number, sourceSlot: number) {
    if (!this.graph) return;

    const adjList: Record<number, number[]> = {};
    for (const linkId in this.graph.links) {
      const link = this.graph.links[linkId];
      if (link) {
        if (!adjList[link.origin_id]) adjList[link.origin_id] = [];
        adjList[link.origin_id].push(link.target_id);
      }
    }

    const hasCycle = formsCycle(adjList, sourceNodeId, targetNodeId);
    if (hasCycle) {
      const originNode = this.graph.getNodeById(sourceNodeId);
      if (originNode) {
        originNode.disconnectOutput(sourceSlot);
        this.showToast("🚫 Circular loops are forbidden in Flow campaigns.", 'error');
      }
    }
  }

  private showToast(message: string, type: 'error' | 'success' | 'warning' = 'error') {
    if (!this.shadowRoot) return;
    const toast = this.shadowRoot.getElementById('c1x-toast');
    if (toast) {
      toast.textContent = message;
      toast.className = 'c1x-toast';
      if (type !== 'error') toast.classList.add(type);
      toast.classList.add('show');
      
      if (this.toastTimeout) clearTimeout(this.toastTimeout);
      this.toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
      }, 3500);
    }
  }

  private openModal(nodeId: number) {
    if (!this.shadowRoot || !this.graph) return;
    this.activeNodeId = nodeId;
    
    const node = this.graph.getNodeById(nodeId) as any;
    if (!node) return;

    const modal = this.shadowRoot.getElementById('config-modal') as HTMLDialogElement;
    const input = this.shadowRoot.getElementById('config-input') as HTMLInputElement;
    const label = this.shadowRoot.querySelector('.c1x-modal-body label') as HTMLLabelElement;
    const headerTitle = this.shadowRoot.querySelector('.c1x-modal-header') as HTMLDivElement;
    
    if (modal && input && label && headerTitle) {
      input.value = node.properties?.segmentName || '';
      headerTitle.textContent = `Configure ${node.title || 'Node'}`;

      switch (node.type) {
        case 'c1x/audience':
          label.textContent = "Segment Name:";
          input.placeholder = "e.g. VIP Customers";
          break;
        case 'c1x/wait':
          label.textContent = "Wait Duration:";
          input.placeholder = "e.g. 3 Days";
          break;
        case 'c1x/action':
          label.textContent = "Action Target / Task:";
          input.placeholder = "e.g. Send Welcome Email";
          break;
        case 'c1x/split':
          label.textContent = "Split Condition:";
          input.placeholder = "e.g. Did Open Email == True";
          break;
        case 'c1x/ai':
          label.textContent = "AI Generation Prompt:";
          input.placeholder = "e.g. Generate 10% Discount subject line";
          break;
        case 'c1x/at_risk_warning':
          label.textContent = "Risk Threshold / Model Score:";
          input.placeholder = "e.g. > 85% Churn Risk";
          break;
        case 'c1x/smart_channel':
          label.textContent = "Fallback Protocol:";
          input.placeholder = "e.g. Wait 12h, then SMS";
          break;
        case 'c1x/audience_growth':
          label.textContent = "Lookalike Source Seed:";
          input.placeholder = "e.g. Last Month Top Buyers";
          break;
        case 'c1x/auto_testing':
          label.textContent = "Optimization Metric:";
          input.placeholder = "e.g. Highest Click-Through Rate";
          break;
        case 'c1x/competitor_detector':
          label.textContent = "Target Competitor Domain:";
          input.placeholder = "e.g. rival.com";
          break;
        case 'c1x/reply_handler':
          label.textContent = "Human Escalation Keyword:";
          input.placeholder = "e.g. 'Speak to manager'";
          break;
        case 'c1x/payment_trigger':
          label.textContent = "Payment Event Type:";
          input.placeholder = "e.g. Subscription Failed";
          break;
        default:
          label.textContent = "Configuration Value:";
          input.placeholder = "e.g. Value";
          break;
      }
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

