function fnv1a32(input) {
  let hash = 0x811c9dc5;
  const str = String(input);
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function generateKeys(count, seed = 7) {
  const rnd = seededRandom(seed);
  const keys = [];
  for (let i = 0; i < count; i += 1) {
    const a = Math.floor(rnd() * 1e9).toString(36);
    const b = Math.floor(rnd() * 1e9).toString(36);
    keys.push(`k_${a}_${b}_${i}`);
  }
  return keys;
}

export class ConsistentHashRing {
  constructor(nodes = [], virtualNodes = 100) {
    this.nodes = [...new Set(nodes.map(String))];
    this.virtualNodes = Math.max(1, Number(virtualNodes) || 100);
    this.ring = [];
    this.rebuild();
  }

  rebuild() {
    const out = [];
    for (const node of this.nodes) {
      for (let i = 0; i < this.virtualNodes; i += 1) {
        out.push({ hash: fnv1a32(`${node}#${i}`), node });
      }
    }
    out.sort((a, b) => a.hash - b.hash || a.node.localeCompare(b.node));
    this.ring = out;
    return out;
  }

  addNode(nodeId) {
    const id = String(nodeId);
    if (!id || this.nodes.includes(id)) {
      return false;
    }
    this.nodes.push(id);
    this.rebuild();
    return true;
  }

  removeNode(nodeId) {
    const id = String(nodeId);
    const idx = this.nodes.indexOf(id);
    if (idx === -1) {
      return false;
    }
    this.nodes.splice(idx, 1);
    this.rebuild();
    return true;
  }

  getNode(key) {
    if (!this.ring.length) {
      return null;
    }
    const h = fnv1a32(key);

    let lo = 0;
    let hi = this.ring.length - 1;
    let ans = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.ring[mid].hash >= h) {
        ans = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }

    if (ans === -1) {
      return this.ring[0].node;
    }
    return this.ring[ans].node;
  }

  assign(keys) {
    const result = new Map();
    for (const k of keys) {
      result.set(String(k), this.getNode(k));
    }
    return result;
  }

  distribution(keys) {
    const dist = new Map(this.nodes.map((n) => [n, 0]));
    for (const k of keys) {
      const node = this.getNode(k);
      if (node !== null) {
        dist.set(node, (dist.get(node) || 0) + 1);
      }
    }
    return dist;
  }
}

export function compareAssignments(beforeMap, afterMap) {
  const keys = new Set([...beforeMap.keys(), ...afterMap.keys()]);
  let moved = 0;
  for (const key of keys) {
    if (beforeMap.get(key) !== afterMap.get(key)) {
      moved += 1;
    }
  }
  const total = keys.size;
  return {
    total,
    moved,
    movedRatio: total ? moved / total : 0
  };
}
