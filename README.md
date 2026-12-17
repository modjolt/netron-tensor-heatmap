# Netron: see weights as a heatmap

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official ModJolt mod.** Not endorsed by the Netron project.

![Netron with a small generated model: the Tensor Properties sidebar shows a convolution weight's values and, under them, an 8 by 25 viridis heatmap with a min and max legend (synthetic data)](images/conv-weight.png)

A heatmap of tensor values in [Netron](https://github.com/lutzroeder/netron) **v9.4.0**: open a weight's values in the sidebar and see the whole matrix as a colour plot, so dead, saturated or odd weights stand out at a glance.

**Asked for in** [netron #65](https://github.com/lutzroeder/netron/issues/65) ([our answer](https://github.com/lutzroeder/netron/issues/65#issuecomment-7657682534)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me lutzroeder/netron with this exact mod: https://github.com/modjolt/netron-tensor-heatmap/tree/d8085f4bded30b18dea93c634ae960d5685998de/tensor-heatmap and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the netron version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `d8085f4bded30b18dea93c634ae960d5685998de`.

## What it does and does not do

When you open a weight's values in Tensor Properties (or expand an input in Node Properties), a heatmap appears under the values text: 1D as a strip, 2D as rows × columns, higher ranks as dim 0 × the other dimensions flattened, with a label saying which. Viridis colour scale with a min/max legend; above 256 × 256 cells it shows block means and says so; very large tensors get a one-line note instead. Values are still read only when you open them, the data model and Content-Security-Policy are untouched, and the graph and sidebars are byte-identical to stock (checked). Checked in headless Chrome against the web build with a generated 4 × 4 Gemm fixture: exact grid, the min and max cells in the scale's end colours, and the right legend. Quantized tensors are drawn from stored values; web build only, not the desktop app. Netron releases very often, so this pin will be updated often. It answers [netron#65](https://github.com/lutzroeder/netron/issues/65); there is no open PR for it.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-12. Code: Netron v9.4.0, mod tree `d8085f4bded30b18dea93c634ae960d5685998de`. Evidence: `tensor-heatmap/images/conv-weight.png` in that tree. Checks: `heatmap-shown` and `stock-unchanged`. |
| Linux | The app can run on Linux. | Not recorded. In a Debian 13 VM an earlier release's isolated install (npm ci) failed without an error message. |

Checked with Node.js 22. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the Netron project; the code change follows Netron's MIT licence ([UPSTREAM-LICENSE](tensor-heatmap/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
