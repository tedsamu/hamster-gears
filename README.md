# 🐹 Hamster Gears

A wordless gear-puzzle game for young kids (5–7), set in a cosy night garden. Bean runs in his
hamster wheel; you connect gears and chains so his wheel powers a machine that brings sunflower
seeds to the hungry baby hamsters. Along the way kids discover that:

- meshing gears spin in opposite directions,
- chains reach far and keep the same direction,
- a small gear driven by a big one spins fast (big driven by small is slow).

**Play it:** <https://tedsamu.github.io/hamster-gears/>

![Bean the hamster in his gear wheel, with gears to place and baby hamsters waiting for seeds](docs/screenshot.png)

## Worlds

Five worlds of three levels; each world adds one new idea and reuses the earlier ones.

| World | New idea | Machines |
|---|---|---|
| 1 · Gears | meshing gears flip the direction | seed elevator (left & right), around a rock |
| 2 · Chains | chains reach far and keep the direction; they have a max length | seed conveyors, relay via a post gear |
| 3 · Sizes | small gear = fast, big gear = strong | seed flinger, heavy pumpkin winch, long-range flinger |
| 4 · Racks | a gear pushes a toothed bar | seed-sack lift, sliding bridge, two-half bridge |
| 5 · Cams | a snail cam lifts a hammer, and only turns one way | nut cracker, giant walnut, two-machine breakfast factory |

Mistakes are shown, not told: baskets drop, seeds splash into the pond, the lift clunks into its stop,
and a too-heavy load or a cam turned backwards makes Bean strain while everything freezes.

## Run

```sh
npm install
npm run dev      # http://localhost:5173 (also on your LAN for tablets)
```

Add `?unlock` to the URL to unlock all levels, or `?level=7` to jump straight to a level. Progress is saved in the browser.

## Develop

```sh
npm test         # engine, contraption and level solution tests (Vitest)
npm run build    # type-check + production build into dist/
```

- `src/engine/` – gear/chain solver, placement snapping, and the machine sims (`parts.ts`)
- `src/levels.ts` – worlds and level definitions (each has a reference solution checked by tests)
- `src/render/` – Canvas 2D drawing in the flat "Lantern Night" style (characters, gears, machines, scenery, UI)
- `src/scenes/` – menu and level scenes

## Deployment

Every push to `main` runs the tests, then publishes the build to GitHub Pages ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)). The workflow builds with `--base=/<repo-name>/`, so local `dev` and `preview` are unchanged.

## License

MIT. See [LICENSE](LICENSE).
