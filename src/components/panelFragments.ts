import { cloneVNode, Fragment, type VNode } from 'vue'

/** Map layout children without collapsing the Vue reconciliation scopes.
 * A keyed v-for Fragment owns locally keyed branches (often numeric 0/1).
 * Moving those branches into one flat sibling array makes their keys collide.
 * Fragments add no DOM wrapper, so layout still measures the same elements.
 */
export function mapPanelLeaves(nodes: VNode[], map: (node: VNode) => VNode | null): VNode[] {
  const result: VNode[] = []
  for (const node of nodes) {
    if (!node) continue
    if (node.type === Fragment && Array.isArray(node.children)) {
      const fragment = cloneVNode(node) as VNode & { dynamicChildren: VNode[] | null }
      fragment.children = mapPanelLeaves(node.children as VNode[], map)
      // The compiler's block children describe the original tree, not our
      // transformed leaves. Let Vue reconcile the rebuilt Fragment normally.
      fragment.dynamicChildren = null
      fragment.patchFlag = 0
      result.push(fragment)
    } else {
      const child = map(node)
      if (child) result.push(child)
    }
  }
  return result
}

