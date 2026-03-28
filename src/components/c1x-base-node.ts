// @ts-ignore
import { LGraphNode } from 'litegraph.js';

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
  if (!this.properties.configured && this.graph && this.graph.list_of_graphcanvas && this.graph.list_of_graphcanvas.length > 0) {
    const canvasEl = this.graph.list_of_graphcanvas[0].canvas;
    const event = new CustomEvent('c1x-node-added', { detail: { nodeId: this.id } });
    canvasEl.dispatchEvent(event);
  }
};

C1XBaseNode.prototype.onDrawForeground = function(this: any, ctx: CanvasRenderingContext2D) {
  if (!this.properties.configured) {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#f59e0b'; // Amber warning color
    ctx.rect(0, 0, this.size[0], this.size[1]);
    ctx.stroke();
    ctx.restore();

    // Warning text
    ctx.save();
    ctx.fillStyle = "#f59e0b";
    ctx.font = "12px system-ui";
    ctx.fillText("DRAFT - Needs Config", 10, this.size[1] - 8);
    ctx.restore();
  }
};
