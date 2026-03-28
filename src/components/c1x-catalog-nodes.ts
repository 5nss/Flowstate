import { LiteGraph, LGraphNode } from 'litegraph.js';
import { C1XBaseNode } from './c1x-base-node';

// Audience: Starts graph, 0 in, 1 out
export function C1XAudienceNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XAudienceNode.title = "Audience";
C1XAudienceNode.desc = "Starts the graph (outputs only)";
// @ts-ignore
C1XAudienceNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/audience', C1XAudienceNode as any);

// Wait: 1 in, 1 out
export function C1XWaitNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XWaitNode.title = "Wait";
C1XWaitNode.desc = "Pauses execution";
// @ts-ignore
C1XWaitNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/wait', C1XWaitNode as any);

// Action: 1 in, 1 out
export function C1XActionNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XActionNode.title = "Action";
C1XActionNode.desc = "Executes a task";
// @ts-ignore
C1XActionNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/action', C1XActionNode as any);

// Split: 1 in, 2 outs
export function C1XSplitNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("True", 0);
  this.addOutput("False", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XSplitNode.title = "Split";
C1XSplitNode.desc = "Branches logic";
// @ts-ignore
C1XSplitNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/split', C1XSplitNode as any);

// AI: 1 in, 1 out
export function C1XAINode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XAINode.title = "AI";
C1XAINode.desc = "Dynamic outputs";
// @ts-ignore
C1XAINode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/ai', C1XAINode as any);

// --- ADVANCED CAMPAIGN NODES ---

// At-Risk Customer Early Warning
export function C1XAtRiskNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Safe", 0);
  this.addOutput("At-Risk", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 80];
}
C1XAtRiskNode.title = "At-Risk Warning";
C1XAtRiskNode.desc = "Predictive churn monitoring";
// @ts-ignore
C1XAtRiskNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/at_risk_warning', C1XAtRiskNode as any);

// Smart Channel Switching
export function C1XSmartChannelNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Email", 0);
  this.addOutput("SMS/WhatsApp", 0);
  this.addOutput("Push", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 100];
}
C1XSmartChannelNode.title = "Smart Channel";
C1XSmartChannelNode.desc = "Shifts engagement channel automatically";
// @ts-ignore
C1XSmartChannelNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/smart_channel', C1XSmartChannelNode as any);

// Automatic Audience Growth
export function C1XAudienceGrowthNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XAudienceGrowthNode.title = "Audience Growth";
C1XAudienceGrowthNode.desc = "Lookalike audience expansion";
// @ts-ignore
C1XAudienceGrowthNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/audience_growth', C1XAudienceGrowthNode as any);

// Self-Optimising Testing
export function C1XAutoTestingNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Variant A", 0);
  this.addOutput("Variant B", 0);
  this.addOutput("Variant C", 0);
  this.addOutput("Winner", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 120];
}
C1XAutoTestingNode.title = "Auto Testing";
C1XAutoTestingNode.desc = "Self-optimizing A/B/n test";
// @ts-ignore
C1XAutoTestingNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/auto_testing', C1XAutoTestingNode as any);

// Competitor Research Detector
export function C1XCompetitorNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addOutput("Out", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 60];
}
C1XCompetitorNode.title = "Competitor Detector";
C1XCompetitorNode.desc = "Triggers on intent signals";
// @ts-ignore
C1XCompetitorNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/competitor_detector', C1XCompetitorNode as any);

// Intelligent Reply Handler
export function C1XReplyHandlerNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Resolved", 0);
  this.addOutput("Human", 0);
  this.addOutput("Auto-Reply", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 100];
}
C1XReplyHandlerNode.title = "Reply Handler";
C1XReplyHandlerNode.desc = "Routes email responses";
// @ts-ignore
C1XReplyHandlerNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/reply_handler', C1XReplyHandlerNode as any);

// Payment-Linked Automation
export function C1XPaymentNode(this: any) {
  // @ts-ignore
  LGraphNode.call(this);
  this.addInput("In", 0);
  this.addOutput("Success", 0);
  this.addOutput("Failed", 0);
  this.properties = { configured: false, segmentName: "" };
  this.size = [200, 80];
}
C1XPaymentNode.title = "Payment Auto";
C1XPaymentNode.desc = "Triggers on financial events";
// @ts-ignore
C1XPaymentNode.prototype = Object.create(C1XBaseNode.prototype);
// @ts-ignore
LiteGraph.registerNodeType('c1x/payment_trigger', C1XPaymentNode as any);
