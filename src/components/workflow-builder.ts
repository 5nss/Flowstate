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
    this.showToast("Workflow deployed successfully!");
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
          
          <dialog id="config-modal" class="c1x-modal" style="width:380px;max-height:80vh;overflow-y:auto;">
            <div class="c1x-modal-header">Configure Node</div>
            <div class="c1x-modal-body" id="config-fields-container">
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

      // Suppress ALL of LiteGraph's built-in property editing UIs
      // These render directly on the DOM outside the Shadow DOM and conflict with our modal
      this.canvasInstance.allow_searchbox = false;
      this.canvasInstance.show_info = false;
      
      // Block LiteGraph's default node panel / property editor from rendering
      this.canvasInstance.onShowNodePanel = () => { /* blocked */ };
      this.canvasInstance.processNodeDblClicked = (node: any) => {
        // Route to our custom modal instead of LiteGraph's default panel
        if (node && node.id != null) {
          this.openModal(node.id);
        }
      };
      // Block the prompt() dialog that LiteGraph uses for inline property editing
      this.canvasInstance.prompt = () => { /* blocked */ };

      // Intercept right-click on nodes: show our config modal instead of LiteGraph's context menu
      this.canvasInstance.getNodeMenuOptions = (node: any) => {
        return [
          {
            content: "Configure Properties",
            callback: () => {
              if (node && node.id != null) {
                this.openModal(node.id);
              }
            }
          },
          null, // separator
          {
            content: "Delete Node",
            callback: () => {
              if (node && this.graph) {
                this.graph.remove(node);
              }
            }
          }
        ];
      };

      // Also suppress the default canvas right-click menu (not on a node)
      this.canvasInstance.getCanvasMenuOptions = () => {
        return [];
      };

      this.graph.start();

      this.resizeObserver = new ResizeObserver(() => {
        const parent = canvasEl.parentElement;
        if (parent && this.canvasInstance) {
           this.canvasInstance.resize(parent.clientWidth, parent.clientHeight);
        }
      });
      this.resizeObserver.observe(canvasEl.parentElement!);

      // Open config modal automatically when a new node is added to the graph
      this.graph.onNodeAdded = (node: any) => {
        if (node && !node.properties?.configured) {
          // Small delay to let LiteGraph finish setting up the node
          setTimeout(() => this.openModal(node.id), 50);
        }
      };

      // Hook real-time cycle detection
      this.graph.onNodeConnectionChange = (
        type: number,
        source_node: any,
        source_slot: number,
        target_node?: any,
        _target_slot?: number
      ) => {
        this.debugLog('onNodeConnectionChange fired', { type, source_node: source_node?.id, target_node: target_node?.id });
        if (type === LiteGraph.OUTPUT && target_node) {
          
          if (!source_node.properties?.configured || !target_node.properties?.configured) {
            this.debugLog('DRAFT NODE CONNECTION BLOCKED');
            source_node.disconnectOutput(source_slot);
            this.showToast("Nodes must be configured ('Save' via click) before connecting.");
            return;
          }

          this.debugLog('Triggering validateGraphForCycles');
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

    this.debugLog('adjList built', adjList);
    const hasCycle = formsCycle(adjList, sourceNodeId, targetNodeId);
    this.debugLog('formsCycle result:', hasCycle, sourceNodeId, targetNodeId);
    if (hasCycle) {
      this.debugLog('CYCLE DETECTED, DISCONNECTING');
      const originNode = this.graph.getNodeById(sourceNodeId);
      if (originNode) {
        originNode.disconnectOutput(sourceSlot);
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

  private getNodeFieldConfig(nodeType: string): Array<{key: string, label: string, placeholder: string, type?: string, options?: string[]}> {
    switch (nodeType) {
      case 'c1x/audience':
        return [
          { key: 'segmentName', label: 'Segment Name', placeholder: 'e.g. VIP Customers' },
          { key: 'source', label: 'Data Source', placeholder: 'e.g. CRM / Salesforce / CSV Import' },
          { key: 'filterCriteria', label: 'Filter Criteria', placeholder: 'e.g. Purchase Count > 5' },
          { key: 'refreshInterval', label: 'Auto-Refresh Interval', placeholder: 'e.g. Every 24 hours', type: 'select', options: ['Manual Only', 'Every 1 hour', 'Every 6 hours', 'Every 24 hours', 'Weekly'] }
        ];
      case 'c1x/wait':
        return [
          { key: 'segmentName', label: 'Step Label', placeholder: 'e.g. Cool-Down Period' },
          { key: 'duration', label: 'Wait Duration', placeholder: 'e.g. 3' },
          { key: 'durationUnit', label: 'Duration Unit', placeholder: '', type: 'select', options: ['Minutes', 'Hours', 'Days', 'Weeks'] },
          { key: 'resumeCondition', label: 'Early Resume Condition (optional)', placeholder: 'e.g. User opens email' }
        ];
      case 'c1x/action':
        return [
          { key: 'segmentName', label: 'Action Name', placeholder: 'e.g. Send Welcome Email' },
          { key: 'actionType', label: 'Action Type', placeholder: '', type: 'select', options: ['Send Email', 'Send SMS', 'Send Push Notification', 'Call Webhook', 'Update CRM Record', 'Add Tag'] },
          { key: 'templateId', label: 'Template / Content ID', placeholder: 'e.g. tmpl_welcome_v2' },
          { key: 'fallbackAction', label: 'Fallback on Failure', placeholder: 'e.g. Retry after 1 hour' }
        ];
      case 'c1x/split':
        return [
          { key: 'segmentName', label: 'Split Name', placeholder: 'e.g. Engagement Check' },
          { key: 'conditionField', label: 'Condition Field', placeholder: 'e.g. email_opened' },
          { key: 'conditionOperator', label: 'Operator', placeholder: '', type: 'select', options: ['Equals', 'Not Equals', 'Greater Than', 'Less Than', 'Contains', 'Is Empty'] },
          { key: 'conditionValue', label: 'Condition Value', placeholder: 'e.g. true' }
        ];
      case 'c1x/ai':
        return [
          { key: 'segmentName', label: 'AI Task Name', placeholder: 'e.g. Subject Line Generator' },
          { key: 'aiModel', label: 'Model', placeholder: '', type: 'select', options: ['GPT-4o', 'GPT-4o-mini', 'Claude 3.5 Sonnet', 'Gemini 1.5 Pro', 'Llama 3 70B'] },
          { key: 'apiKey', label: 'API Key', placeholder: 'sk-...', type: 'password' },
          { key: 'aiPrompt', label: 'Generation Prompt', placeholder: 'e.g. Write a 10% discount subject line for {{first_name}}' },
          { key: 'maxTokens', label: 'Max Tokens', placeholder: 'e.g. 150' },
          { key: 'temperature', label: 'Temperature (0-1)', placeholder: 'e.g. 0.7' }
        ];
      case 'c1x/at_risk_warning':
        return [
          { key: 'segmentName', label: 'Monitor Name', placeholder: 'e.g. Churn Risk Monitor' },
          { key: 'riskModel', label: 'Predictive Model', placeholder: '', type: 'select', options: ['Built-in Churn Predictor', 'Custom ML Endpoint', 'RFM Score Based'] },
          { key: 'riskThreshold', label: 'Risk Threshold (%)', placeholder: 'e.g. 85' },
          { key: 'evaluationWindow', label: 'Evaluation Window', placeholder: '', type: 'select', options: ['Last 7 days', 'Last 14 days', 'Last 30 days', 'Last 90 days'] },
          { key: 'modelEndpoint', label: 'Custom Model Endpoint (if applicable)', placeholder: 'https://api.example.com/predict' }
        ];
      case 'c1x/smart_channel':
        return [
          { key: 'segmentName', label: 'Channel Strategy Name', placeholder: 'e.g. Multi-Touch Outreach' },
          { key: 'primaryChannel', label: 'Primary Channel', placeholder: '', type: 'select', options: ['Email', 'SMS', 'WhatsApp', 'Push Notification', 'Instagram DM'] },
          { key: 'fallbackChannel', label: 'Fallback Channel', placeholder: '', type: 'select', options: ['SMS', 'WhatsApp', 'Push Notification', 'Email', 'Instagram DM'] },
          { key: 'waitBeforeFallback', label: 'Wait Before Fallback', placeholder: 'e.g. 12 hours' },
          { key: 'engagementSignal', label: 'Engagement Signal to Track', placeholder: '', type: 'select', options: ['Email Open', 'Link Click', 'App Open', 'Any Interaction'] }
        ];
      case 'c1x/audience_growth':
        return [
          { key: 'segmentName', label: 'Growth Campaign Name', placeholder: 'e.g. Q4 Expansion' },
          { key: 'seedAudience', label: 'Seed Audience Source', placeholder: 'e.g. Top 500 Buyers Last Month' },
          { key: 'platform', label: 'Ad Platform', placeholder: '', type: 'select', options: ['Meta (Facebook/Instagram)', 'Google Ads', 'LinkedIn', 'TikTok', 'All Platforms'] },
          { key: 'lookalikePercent', label: 'Lookalike Similarity (%)', placeholder: 'e.g. 1 (top 1% match)' },
          { key: 'dailyBudget', label: 'Daily Budget Cap ($)', placeholder: 'e.g. 500' }
        ];
      case 'c1x/auto_testing':
        return [
          { key: 'segmentName', label: 'Test Name', placeholder: 'e.g. Subject Line Test March' },
          { key: 'variantCount', label: 'Number of Variants', placeholder: 'e.g. 4', type: 'select', options: ['2', '3', '4', '5', '6', '7', '8'] },
          { key: 'sampleSize', label: 'Sample Size (%)', placeholder: 'e.g. 10' },
          { key: 'optimizationMetric', label: 'Optimize For', placeholder: '', type: 'select', options: ['Open Rate', 'Click-Through Rate', 'Revenue Per Customer', 'Conversion Rate'] },
          { key: 'confidenceLevel', label: 'Statistical Confidence', placeholder: '', type: 'select', options: ['90%', '95%', '99%'] }
        ];
      case 'c1x/competitor_detector':
        return [
          { key: 'segmentName', label: 'Monitor Name', placeholder: 'e.g. Competitor Watch Q1' },
          { key: 'competitorDomains', label: 'Competitor Domains (comma-separated)', placeholder: 'e.g. rival.com, competitor.io' },
          { key: 'intentProvider', label: 'Intent Data Provider', placeholder: '', type: 'select', options: ['Bombora', 'G2 Buyer Intent', 'ZoomInfo', 'Custom Webhook'] },
          { key: 'intentApiKey', label: 'Provider API Key', placeholder: 'key_...', type: 'password' },
          { key: 'triggerAction', label: 'On Detection', placeholder: '', type: 'select', options: ['Start Outreach Sequence', 'Alert Sales Team', 'Add to Retargeting Audience', 'Send Competitive Offer'] }
        ];
      case 'c1x/reply_handler':
        return [
          { key: 'segmentName', label: 'Handler Name', placeholder: 'e.g. Inbound Reply Router' },
          { key: 'nlpProvider', label: 'NLP / AI Provider', placeholder: '', type: 'select', options: ['OpenAI GPT-4o', 'Google Gemini', 'AWS Comprehend', 'Custom Endpoint'] },
          { key: 'nlpApiKey', label: 'NLP API Key', placeholder: 'sk-...', type: 'password' },
          { key: 'escalationKeywords', label: 'Human Escalation Keywords', placeholder: 'e.g. manager, refund, cancel, complaint' },
          { key: 'autoReplyTemplate', label: 'Auto-Reply Template ID', placeholder: 'e.g. tmpl_auto_ack_v1' },
          { key: 'crmUpdateField', label: 'CRM Field to Update', placeholder: 'e.g. last_reply_sentiment' }
        ];
      case 'c1x/payment_trigger':
        return [
          { key: 'segmentName', label: 'Trigger Name', placeholder: 'e.g. Failed Payment Recovery' },
          { key: 'paymentProvider', label: 'Payment Provider', placeholder: '', type: 'select', options: ['Stripe', 'PayPal', 'Braintree', 'Razorpay', 'Custom Webhook'] },
          { key: 'paymentApiKey', label: 'Provider API / Webhook Key', placeholder: 'whsec_...', type: 'password' },
          { key: 'eventType', label: 'Payment Event', placeholder: '', type: 'select', options: ['Payment Failed', 'Subscription Renewed', 'Subscription Cancelled', 'Refund Issued', 'Spending Milestone Reached'] },
          { key: 'milestoneAmount', label: 'Milestone Amount (if applicable, $)', placeholder: 'e.g. 1000' }
        ];
      default:
        return [
          { key: 'segmentName', label: 'Name', placeholder: 'e.g. My Node' }
        ];
    }
  }

  private openModal(nodeId: number) {
    if (!this.shadowRoot || !this.graph) return;
    this.activeNodeId = nodeId;
    
    const node = this.graph.getNodeById(nodeId) as any;
    if (!node) return;

    const modal = this.shadowRoot.getElementById('config-modal') as HTMLDialogElement;
    const container = this.shadowRoot.getElementById('config-fields-container');
    const headerTitle = this.shadowRoot.querySelector('.c1x-modal-header') as HTMLDivElement;
    
    if (modal && container && headerTitle) {
      headerTitle.textContent = `Configure ${node.title || 'Node'}`;
      container.innerHTML = '';

      const fields = this.getNodeFieldConfig(node.type);

      for (const field of fields) {
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-bottom:8px;';

        const label = document.createElement('label');
        label.textContent = field.label;
        label.style.cssText = 'font-weight:500;font-size:0.8rem;color:#475569;';
        wrapper.appendChild(label);

        if (field.type === 'select' && field.options) {
          const select = document.createElement('select');
          select.setAttribute('data-config-key', field.key);
          select.className = 'c1x-select';
          for (const opt of field.options) {
            const option = document.createElement('option');
            option.value = opt;
            option.textContent = opt;
            if (node.properties?.[field.key] === opt) option.selected = true;
            select.appendChild(option);
          }
          wrapper.appendChild(select);
        } else {
          const input = document.createElement('input');
          input.setAttribute('data-config-key', field.key);
          input.type = field.type || 'text';
          input.placeholder = field.placeholder;
          input.value = node.properties?.[field.key] || '';
          input.style.cssText = 'padding:0.5rem;border:1px solid #cbd5e1;border-radius:4px;font-family:inherit;outline:none;font-size:0.875rem;';
          wrapper.appendChild(input);
        }
        container.appendChild(wrapper);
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
        const container = this.shadowRoot.getElementById('config-fields-container');
        if (container) {
          const inputs = container.querySelectorAll('[data-config-key]');
          inputs.forEach((el: any) => {
            const key = el.getAttribute('data-config-key');
            if (key) {
              node.properties[key] = el.value;
            }
          });
        }
        node.properties.configured = true;
        if (node.properties.segmentName && node.properties.segmentName.trim() !== '') {
          node.title = node.properties.segmentName;
        }
        node.setDirtyCanvas(true, true);
      }
    }
    this.activeNodeId = null;
  }
}

