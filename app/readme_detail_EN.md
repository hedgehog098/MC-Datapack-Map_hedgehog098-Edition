# MC Datapack Map — hedgehog098 Edition

[首页 / Home](../README.md)
Optimized and modified by hedgehog098.

A local Minecraft biome and structure map for vanilla worlds and world-generation datapacks, based on [MC Datapack Map by Jochen Jacobs (jacobsjo)](https://github.com/jacobsjo/mc-datapack-map).

[中文使用说明](readme_detail_CN.md) · [Project structure (中文)](docs/PROJECT-STRUCTURE.md) · [Modification notice](../NOTICE.md) · [MIT License](../LICENSE.txt)

Run installation commands from the repository root; run all `npm` commands after `cd app`.

## Features

- Set structure icon priorities and see which priority levels are hidden at the current zoom.
- See structure calculation progress and pending or failed icon downloads.
- Use **Structures only** in the map display options to stop biome rendering and release tile workers while keeping structure icons and route search available.
- Enter X/Z coordinates to move the map center.
- Optionally show Nether X/Z (floor(Overworld coordinates ÷ 8), rounding toward negative infinity) beside Overworld route results and in map marker popups. The toggle is saved and defaults to off; map navigation, copied lists, routes, and search memories remain unchanged.
- Restore settings, map position, and imported datapacks in the same browser and origin. ZIP imports keep an extra copy for the recent list only when recents are enabled.
- Search multiple structure types as one group, with a default limit of 50 results or a 70,000-block radius. Set limits, minimum spacing, and optional X/Z bounds in the sidebar. Bounds are inclusive. Leave an endpoint blank for an open range. The collapsed panel shows active bounds. If the circle misses them, you can search once without bounds and keep the saved filter.
- Generate an approximate open travel route, copy its X/Z list, and exclude results from the last two nonempty searches in the same world.
- Delete a single saved search after confirmation, or clear both memories.
- Export each saved search to `route.json` with its original world settings, ordered stops, stable IDs, and coordinate semantics. Unavailable geometry is omitted. See the [format reference (中文)](docs/ROUTE-FORMAT.md); the world fingerprint is not a save/server UUID.
- Collapse the datapack list and use a simplified desktop/mobile interface.
- Reclaim off-screen markers and tiles, transfer typed tile buffers between workers, and cancel obsolete work.
- Correctly parse single-biome structure definitions, including Terralith's four seasonal skyland mage towers.

## Setup dev environment

Download or clone this repository, open its directory, and run one file:

```sh
bash 首次安装.command
```

On macOS, you can also double-click **`首次安装.command`**. Initial setup requires internet access.

The script prepares a compatible Node.js runtime, installs dependencies from the lockfile, downloads and verifies vanilla assets, and builds the production map. Python is not required. Setup options are centralized at the top of [首次安装.command](../首次安装.command); see the [configuration reference](docs/PROJECT-STRUCTURE.md#一键配置选项).

An existing project-local Node takes precedence, followed by a compatible system Node (>=22.18). If needed, the script downloads a checksum-verified runtime into `app/.tools/node` without changing system Node or shell profiles. Re-running setup reinstalls locked dependencies, reuses valid assets, and rebuilds the site.

To finish setup and immediately start development:

```sh
bash 首次安装.command --dev
```

The development page is at http://127.0.0.1:5173/. Keep the terminal open; press Control+C to stop.

Automatic runtime installation supports macOS and Linux on arm64/x64. The macOS setup uses the system shell, curl, tar, and checksum tools. System dependencies on Linux depend on the distribution. Native Windows setup is not provided; use a suitable WSL environment. The graphical `.command` launcher is for macOS.

## Daily use

After setup, double-click **`启动地图.command`** on macOS to open http://127.0.0.1:4173/. It invokes setup if required dependencies, the default vanilla pack, or the build are missing.

From a terminal, run `npm run preview` after setup. If Node was installed only inside this project, first run this in the repository root:

```sh
export PATH="$PWD/app/.tools/node/bin:$PATH"
```

Use the same browser and address to retain settings: ports 4173 and 5173 have separate browser storage, as do `localhost` and `127.0.0.1`. Clearing site data or using a private browsing session can remove saved settings and packs.

After changing source files, run `npm run build` and refresh the production page. The daily launcher does not automatically rebuild an existing build. Development mode updates as source files change.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run assets` | Validate cached vanilla resources and download missing or invalid files |

The upstream Python generator remains available via `npm run createZips` for advanced asset rebuilding; it requires Python and `pip install -r scripts/requirements.txt`. It is not part of normal setup.

## Accuracy and performance

Nether block coordinates follow [Minecraft Wiki’s coordinate conversion](https://minecraft.wiki/w/Nether_Portal#Coordinate_conversion): 17 → 2, −9 → −2, −1 → −1. Existing portals and terrain can change the actual destination.

Structure checks sample biomes at the structure generation point's height, independently of the map display height. The map does not fully simulate every block-placement rule or support every structure type. Use matching Minecraft versions, seeds, datapacks, and world-generation settings when checking predictions in-game.

Routes use nearest-neighbor and 2-opt heuristics on X/Z straight-line distances. They are not guaranteed optimal, do not account for terrain or portals, and do not guarantee the nearest set of results when a limit is reached. The last two nonempty searches are excluded only within the same saved world identity.

If world data fails to load, check the pack version and integrity, then choose **Reload Packs** to retry.

High-priority icons remain visible farther out and can increase computation. Complex datapacks may take longer to search. Setup downloads assets; structure icons and Modrinth features can still require network access.

## Credits and sharing

The original copyright notice and MIT License are retained in [LICENSE.txt](../LICENSE.txt). See [NOTICE.md](../NOTICE.md) for modification credits and third-party material conditions. The upstream [map](https://map.jacobsjo.eu/) and [translation project](https://weblate.catter.dev/projects/jacobsjo/mc-datapack-map/) belong to the original project; this edition is not an official upstream release.

Do not include local runtime installations, generated assets or private datapacks in a source upload. The relevant generated directories are ignored by Git; review staged files before sharing.

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
