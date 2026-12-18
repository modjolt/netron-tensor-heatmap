# Netron: see weights as a heatmap

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the Netron project.

![Netron with SqueezeNet from the ONNX model zoo: the first convolution's 64 x 3 x 3 x 3 weights shown as a 64 by 27 viridis heatmap at the end of the values, with the legend -0.85 to 0.74](images/squeezenet.png)

Open a weight's values in [Netron](https://github.com/lutzroeder/netron)'s sidebar and see the whole tensor as a colour plot, so dead, saturated or odd weights stand out at a glance. For Netron **v9.4.0**.

[Asked for in 2017](https://github.com/lutzroeder/netron/issues/65), and still open.

**Try it on your own model**, without installing anything, if you have [uv](https://docs.astral.sh/uv/):

```bash
uvx --from https://github.com/modjolt/netron-tensor-heatmap/releases/download/v1/netron-9.4.0+modjolt.1-py3-none-any.whl netron model.onnx
```

Click a weight in the graph (the `W` of a `Conv`, say), then the button next to its value. The heatmap is at the end of the values, above Metrics.

**Install it** with uv, pipx or pip:

```bash
uv tool install --force https://github.com/modjolt/netron-tensor-heatmap/releases/download/v1/netron-9.4.0+modjolt.1-py3-none-any.whl
```

```bash
pip install https://github.com/modjolt/netron-tensor-heatmap/releases/download/v1/netron-9.4.0+modjolt.1-py3-none-any.whl
```

Everything else is the Netron you know: every format it opens, the browser it starts.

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

When you open a weight's values in Tensor Properties (or expand an input in Node Properties), a heatmap appears under the values text: 1D as a strip, 2D as rows × columns, higher ranks as dim 0 × the other dimensions flattened, with a label saying which. Viridis colour scale with a min/max legend; above 256 × 256 cells it shows block means and says so; very large tensors get a one-line note instead. Values are still read only when you open them, the data model and Content-Security-Policy are untouched, and the graph and sidebars are byte-identical to stock (checked). Checked in headless Chrome against the web build with a generated 4 × 4 Gemm fixture: exact grid, the min and max cells in the scale's end colours, and the right legend. Quantized tensors are drawn from stored values; web build only, not the desktop app.

**Where the download comes from.** [A public workflow](https://github.com/modjolt/netron-tensor-heatmap/blob/main/.github/workflows/release.yml) builds it from Netron's source and [the patch here](tensor-heatmap/patch.diff), installs it on Linux, Windows and an Intel Mac with Python 3.10 and 3.14, runs the checks above in Chrome on Linux against stock Netron recorded on the same machine, and only then makes the release. `gh attestation verify <file> --repo modjolt/netron-tensor-heatmap` shows where a file was built. I also tried it on an Apple silicon Mac with SqueezeNet from the ONNX model zoo. Netron releases very often, so this pin will be updated often. It answers [netron#65](https://github.com/lutzroeder/netron/issues/65); there is no open PR for it.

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
