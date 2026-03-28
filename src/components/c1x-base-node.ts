// @ts-ignore
import { LGraphNode } from 'litegraph.js';

// Color map for node types
const NODE_COLORS: Record<string, { bg: string; title: string }> = {
  'c1x/audience':           { bg: '#1a2744', title: '#3b82f6' },
  'c1x/wait':               { bg: '#1a2e2a', title: '#10b981' },
  'c1x/action':             { bg: '#2a1f3d', title: '#8b5cf6' },
  'c1x/split':              { bg: '#2d2a1a', title: '#f59e0b' },
  'c1x/ai':                 { bg: '#2d1a2a', title: '#ec4899' },
  'c1x/at_risk_warning':    { bg: '#2d1a1a', title: '#ef4444' },
  'c1x/smart_channel':      { bg: '#1a2744', title: '#06b6d4' },
  'c1x/audience_growth':    { bg: '#1a2e2a', title: '#22c55e' },
  'c1x/auto_testing':       { bg: '#2d2a1a', title: '#eab308' },
  'c1x/competitor_detector':{ bg: '#2d1a1a', title: '#f97316' },
  'c1x/reply_handler':      { bg: '#1a2744', title: '#6366f1' },
  'c1x/payment_trigger':    { bg: '#1a2e2a', title: '#14b8a6' },
};

export function C1XBaseNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  
  this.addInput("In", 0);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}

C1XBaseNode.title = "Draftable Node";
C1XBaseNode.desc = "A node that requires configuration.";

// @ts-ignore
C1XBaseNode.prototype = Object.create(LGraphNode.prototype);

C1XBaseNode.prototype.onAdded = function(this: any) {
  // Apply color scheme
  const colors = NODE_COLORS[this.type];
  if (colors) {
    this.color = colors.bg;
    this.bgcolor = colors.bg;
    this.boxcolor = colors.title;
  }
  
  if (!this.properties.configured && this.graph && this.graph.list_of_graphcanvas && this.graph.list_of_graphcanvas.length > 0) {
    const canvasEl = this.graph.list_of_graphcanvas[0].canvas;
    const event = new CustomEvent('c1x-node-added', { detail: { nodeId: this.id } });
    canvasEl.dispatchEvent(event);
  }
};

C1XBaseNode.prototype.onDrawForeground = function(this: any, ctx: CanvasRenderingContext2D) {
  if (!this.properties.configured) {
    // Dashed amber border for unconfigured
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f59e0b';
    ctx.rect(0, 0, this.size[0], this.size[1]);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#f59e0b";
    ctx.font = "bold 11px Inter, system-ui";
    ctx.fillText("\u26a0 DRAFT \u2014 Needs Config", 10, this.size[1] - 8);
    ctx.restore();
  } else {
    // Solid green border for configured
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#22c55e';
    ctx.rect(0, 0, this.size[0], this.size[1]);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#22c55e";
    ctx.font = "bold 11px Inter, system-ui";
    ctx.fillText("\u2713 Configured", 10, this.size[1] - 8);
    ctx.restore();
  }
};

C1XBaseNode.prototype.onDblClick = function(this: any, _e: any, _pos: any, _canvas: any) {
  if (this.graph && this.graph.list_of_graphcanvas && this.graph.list_of_graphcanvas.length > 0) {
    const canvasEl = this.graph.list_of_graphcanvas[0].canvas;
    const event = new CustomEvent('c1x-node-added', { detail: { nodeId: this.id } });
    canvasEl.dispatchEvent(event);
  }
  return true;
};
