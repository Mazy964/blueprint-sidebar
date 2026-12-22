// 拖放前后的关系约定。节点状态、队员的运行状态、折叠和坐标不参与比对。
export function 图纸关系(nodes, 连线们) {
  const 同层 = new Map(), 母组 = new Map(), 正式 = new Set();
  for (const n of nodes) {
    if (n.灰 || n.队员 || n.隐藏) continue;
    const id = n.node_id ?? n.编号 ?? n.键;
    const 母 = n.上一层 ?? n.接在 ?? '';
    正式.add(id);
    if (!同层.has(母)) 同层.set(母, []);
    同层.get(母).push([id, n.序 ?? 0]);
    if (!n.并行母组) continue;
    if (!母组.has(n.并行母组)) 母组.set(n.并行母组, []);
    母组.get(n.并行母组).push(id);
  }
  const 层 = [...同层.keys()].sort().map(母 => [母, 同层.get(母)
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0], 'en', { numeric: true })).map(([id]) => id)]);
  const 组 = [...母组.values()].filter(们 => 们.length > 1).map(们 => 们.sort()).sort((a, b) => a[0].localeCompare(b[0]));
  const 线 = 连线们.filter(l => 正式.has(l.从) && 正式.has(l.到)).map(l => [l.从, l.到]).sort();
  return JSON.stringify([层, 组, 线]);
}
