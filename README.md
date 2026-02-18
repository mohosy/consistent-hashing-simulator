<div align="center">
  <img src="docs/hero.svg" alt="Consistent Hashing Simulator Hero" width="100%" />
</div>

# Consistent Hashing Simulator

Interactive project to visualize and analyze consistent hashing behavior under topology changes.

## Features

- Configurable node set and virtual node count
- Deterministic key generation for reproducible experiments
- Ring visualization on canvas
- Per-node key distribution table
- Add/remove node workflows
- Exact key remap metrics after topology change

## Run locally

```bash
cd /Users/mo/Downloads/consistent-hashing-simulator
python3 -m http.server 8844
```

Open: `http://127.0.0.1:8844`

## Tests

```bash
cd /Users/mo/Downloads/consistent-hashing-simulator
npm test
```

## Files

- `/Users/mo/Downloads/consistent-hashing-simulator/index.html`
- `/Users/mo/Downloads/consistent-hashing-simulator/styles.css`
- `/Users/mo/Downloads/consistent-hashing-simulator/src/hashring.js`
- `/Users/mo/Downloads/consistent-hashing-simulator/src/app.js`
- `/Users/mo/Downloads/consistent-hashing-simulator/tests/hashring.test.mjs`
