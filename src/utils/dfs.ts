/**
 * Decoupled Depth-First Search Pathfinding Utility
 * Operates purely on an adjacency list, cleanly separated from LiteGraph DOM or logic.
 */

export type AdjacencyList = Record<number, number[]>;

/**
 * Checks if adding an edge from `sourceId` to `targetId` forms a cycle.
 * A cycle exists if there is ALREADY a path from `targetId` back to `sourceId`.
 */
export function formsCycle(
  adjList: AdjacencyList,
  sourceId: number,
  targetId: number
): boolean {
  return hasPath(adjList, targetId, sourceId);
}

/**
 * Standard DFS to find if any path exists between a start node and a destination.
 */
function hasPath(
  adjList: AdjacencyList,
  startNode: number,
  destination: number,
  visited: Set<number> = new Set()
): boolean {
  if (startNode === destination) return true;
  if (visited.has(startNode)) return false;

  visited.add(startNode);
  
  const neighbors = adjList[startNode] || [];
  for (const neighbor of neighbors) {
    if (hasPath(adjList, neighbor, destination, visited)) {
      return true;
    }
  }

  return false;
}
