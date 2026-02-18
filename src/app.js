import {
  ConsistentHashRing,
  compareAssignments,
  generateKeys
} from "./hashring.js";

const refs = {
  nodesInput: document.getElementById("nodes-input"),
  vnodesInput: document.getElementById("vnodes-input"),
  keysInput: document.getElementById("keys-input"),
  buildBtn: document.getElementById("build-btn"),
  addBtn: document.getElementById("add-node-btn"),
  removeBtn: document.getElementById("remove-node-btn"),
  status: document.getElementById("status"),
  canvas: document.getElementById("ring-canvas"),
  summary: document.getElementById("summary"),
  distBody: document.querySelector("#dist-table tbody")
};

let ring = null;
let keys = [];
let currentAssignments = null;

function setStatus(message, isError = false) {
  refs.status.textContent = message;
  refs.status.style.color = isError ? "#fca5a5" : "#9ef2c5";
}

function parseNodes(raw) {
  return [...new Set(raw.split(",").map((x) => x.trim()).filter(Boolean))];
}

function colorForNode(name) {
  const palette = ["#0ea5e9", "#22c55e", "#f97316", "#eab308", "#ef4444", "#a855f7", "#14b8a6"];
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 33 + name.charCodeAt(i)) >>> 0;
  }
  return palette[h % palette.length];
}

function drawRing() {
  const ctx = refs.canvas.getContext("2d");
  const w = refs.canvas.width;
  const h = refs.canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * 0.34;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(154, 188, 219, 0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (!ring || !ring.ring.length) {
    return;
  }

  const nodeShown = new Set();
  for (const token of ring.ring) {
    const angle = (token.hash / 0xffffffff) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;

    ctx.fillStyle = colorForNode(token.node);
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();

    if (!nodeShown.has(token.node)) {
      nodeShown.add(token.node);
      const lx = cx + Math.cos(angle) * (radius + 26);
      const ly = cy + Math.sin(angle) * (radius + 26);
      ctx.fillStyle = "#e9f4ff";
      ctx.font = "12px Space Grotesk";
      ctx.fillText(token.node, lx - 18, ly + 4);
    }
  }
}

function renderDistribution() {
  refs.distBody.innerHTML = "";
  if (!ring) {
    return;
  }

  const dist = ring.distribution(keys);
  for (const node of ring.nodes) {
    const count = dist.get(node) || 0;
    const pct = keys.length ? ((count / keys.length) * 100).toFixed(2) : "0.00";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${node}</td>
      <td>${count}</td>
      <td>${pct}%</td>
    `;
    refs.distBody.appendChild(tr);
  }
}

function renderSummary(remap = null) {
  refs.summary.innerHTML = "";
  if (!ring) {
    return;
  }

  const fields = [
    `Nodes: ${ring.nodes.length}`,
    `Virtual nodes: ${ring.virtualNodes}`,
    `Ring tokens: ${ring.ring.length}`,
    `Keys: ${keys.length}`
  ];

  if (remap) {
    fields.push(`Moved keys: ${remap.moved}/${remap.total}`);
    fields.push(`Moved ratio: ${(remap.movedRatio * 100).toFixed(2)}%`);
  }

  for (const text of fields) {
    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = text;
    refs.summary.appendChild(badge);
  }
}

function rebuild() {
  try {
    const nodes = parseNodes(refs.nodesInput.value);
    const vnodes = Number(refs.vnodesInput.value);
    const keyCount = Number(refs.keysInput.value);

    if (nodes.length < 2) {
      throw new Error("Please provide at least 2 nodes");
    }
    if (!Number.isInteger(vnodes) || vnodes < 1) {
      throw new Error("Virtual nodes must be >= 1");
    }
    if (!Number.isInteger(keyCount) || keyCount < 10) {
      throw new Error("Key count must be >= 10");
    }

    ring = new ConsistentHashRing(nodes, vnodes);
    keys = generateKeys(keyCount, 19);
    currentAssignments = ring.assign(keys);

    drawRing();
    renderDistribution();
    renderSummary();
    setStatus("Ring rebuilt");
  } catch (error) {
    setStatus(error.message || "Failed to rebuild", true);
  }
}

function mutate(kind) {
  try {
    if (!ring) {
      rebuild();
    }

    const before = ring.assign(keys);
    const nodeId = prompt(kind === "add" ? "Node id to add" : "Node id to remove", kind === "add" ? "node-new" : "node-c");
    if (!nodeId) {
      return;
    }

    let changed = false;
    if (kind === "add") {
      changed = ring.addNode(nodeId.trim());
    } else {
      changed = ring.removeNode(nodeId.trim());
    }

    if (!changed) {
      setStatus("No topology change applied", true);
      return;
    }

    refs.nodesInput.value = ring.nodes.join(",");
    const after = ring.assign(keys);
    currentAssignments = after;

    const remap = compareAssignments(before, after);
    drawRing();
    renderDistribution();
    renderSummary(remap);
    setStatus(`${kind === "add" ? "Added" : "Removed"} ${nodeId.trim()}`);
  } catch (error) {
    setStatus(error.message || "Topology update failed", true);
  }
}

refs.buildBtn.addEventListener("click", rebuild);
refs.addBtn.addEventListener("click", () => mutate("add"));
refs.removeBtn.addEventListener("click", () => mutate("remove"));

rebuild();
