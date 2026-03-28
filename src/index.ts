import { WorkflowBuilder } from './components/workflow-builder';

// Register the custom element globally if it hasn't been registered yet
if (!customElements.get('c1x-workflow-builder')) {
  customElements.define('c1x-workflow-builder', WorkflowBuilder);
}
