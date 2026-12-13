# lutzroeder/netron: See a weight tensor as a heatmap under its values in Netron's sidebar

_In the author's words:_ Tensor visualization (netron issue #65 'Show tensors as graph or color plot'): when you open a weight tensor's values in the sidebar, Netron also draws a small heatmap of the values under the text: 1D tensors as a strip, 2D as rows x columns, higher ranks as dim 0 x the other dims flattened, with a label of what is shown, a colour scale (viridis) with a min/max legend, and downsampling (mean of blocks, said in the label) so large tensors stay fast. Everything else in the sidebar and the graph is unchanged.

## What it does

**Benefit:** in Netron, when you open the values of a weight tensor (an initializer) in the sidebar, a small **heatmap** of those values appears right under the existing values text, so dead, saturated or oddly structured weights show at a glance.

- **1D** tensors (biases) are drawn as a one-row strip, **2D** as rows × columns, and **higher ranks** as dim 0 × the other dims flattened (for a conv weight `[out, in, kh, kw]`: one row per output channel). A label says which layout is shown, e.g. `heatmap: 8 × 25 (dim 0 × dims 1–3 flattened)`.
- Colour scale: viridis (dark purple = the tensor's minimum, yellow = its maximum), with a small legend bar showing the **min** and **max** values.
- Large tensors stay fast: the grid is capped at 256 × 256 cells; bigger ones are **downsampled** (each cell is the mean of a block) and the label says so, e.g. `320 × 600 (rows × columns), downsampled to 160 × 200 (mean of 2 × 3 blocks)`. Tensors over 8,388,608 values (the size limit Netron's own sidebar metrics use) get a one-line note instead of a heatmap.
- It works wherever Netron shows tensor values: the **Tensor Properties** sidebar (click a weight in a node, then the value button) and an expanded input in **Node Properties**. Values are only read when you open them, as before.
- Everything else is unchanged: the values text, the rest of the sidebars and the graph render exactly as stock. Non-numeric tensors (strings, booleans, complex) and scalars get no heatmap.

Answers [lutzroeder/netron#65 "Tensor visualization"](https://github.com/lutzroeder/netron/issues/65) ("Show tensors as graph or color plot").

![A 320 × 600 dense weight of a small made-up model, downsampled to 160 × 200, under its values](images/downsampled.png)

![A conv weight [8, 1, 5, 5] shown as 8 rows (output channels) × 25 columns](images/conv-weight.png)

![The test fixture: a known 4 × 4 Gemm weight, min -2 and max 3](images/fixture.png)

The models in the screenshots are self-generated with synthetic weights (`checks/models.mjs`); no third-party model files are used.

- **Verified on:** Netron **v9.4.0** (commit `66395848d534`, released 2026-12-11, the latest release on 2026-12-12; `source/view.js` on `main` is still identical to it), web build (`node package.js build web`) in headless Chrome, macOS (darwin-arm64), **Node 22.22.1**. Netron releases very often, so this mod is pinned to v9.4.0; on a newer release, `modjolt update` re-applies it and runs the checks again. Not tried in the Electron desktop app (same `view.js`, but not checked).

**Checks** (headless Chrome against the built web app; models are opened through Netron's own `?url=` loading from a local test server, and every request to another host is refused):

- `heatmap-shown` (proof, fails without the mod: "no heatmap under the values in Tensor Properties"): opens `checks/fixture.onnx` (Gemm with a known 4 × 4 weight `W` and bias `b`, written byte for byte by `checks/models.mjs`; the check also confirms the committed file equals what the script writes), clicks `B ⟨4×4⟩` in the Gemm node, then the value button. Asserts: a 4 × 4 canvas grid under the values, visible and not covered; the min cell (row 0, col 1, -2) is exactly viridis's low end `#440154` and the max cell (row 2, col 1, 3) exactly its high end `#fde725`, no other cell has an end colour, two other cells have the expected in-between colours (so the grid is not transposed); the legend bar ends are the same two colours and the legend reads `-2` and `3`; the values text is still there. The bias shows as a 1 × 4 strip with legend `-0.25` / `1`. On a second, generated model: a conv weight `[8,1,5,5]` gives an 8 × 25 grid labelled as flattened, and a `[320, 600]` weight gives a 160 × 200 grid labelled as downsampled.
- `stock-unchanged` (guard): the graph after loading and after selecting `W`, the Node Properties sidebar of the Gemm node, the Tensor Properties sidebars of `W` and `b` with their values opened (the heatmap block taken out), and the values text of both are byte-identical (`outerHTML`/text) to stock v9.4.0 (7 snapshots in `checks/stock-dom.json`, recorded from stock with `heatmap.mjs record`, recorded twice and identical).
- The app's own tests (`modjolt test`): Netron's model test runner (`test/models.js`, which loads each model and renders its graph and sidebars with a mock document) on 11 ONNX test models (candy, float, conv_autopad, complex_init, bfloat16.raw_data, Exermote, Kmeans, LabelEncoder, issue_119, catboost, int4.int32_data): untouched v9.4.0 passes and so does the mod. These models are downloaded by the runner the first time (network needed once). The runner does not open tensor values, so the heatmap code itself is covered by the checks above, not by these tests. `npm run lint`'s eslint is clean on `source/view.js`.

**Limits**

- Values are shown as Netron decodes them: quantized tensors are drawn from their stored values, not de-quantized.
- Downsampling uses block means, so single extreme weights inside a large tensor can be averaged away (the legend still shows the true min and max).
- Rank 3+ tensors are shown as dim 0 × the rest flattened; there is no per-channel tile view or channel picker.
- One fixed colour map (viridis); no diverging scale centred on zero, no hover readout of a cell's value.
- Tensors over 8,388,608 values get no heatmap (a note says so).
- Checked in the web build only, light theme; the labels use Netron's own sidebar styles in dark mode but no check covers it.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export tensor-heatmap --url <its GitHub address, pinned to a commit>`)._

## What changes

- `source/index.html`
- `source/view.js`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/lutzroeder/netron.git |
| Base / mod version | v9.4.0 (`66395848d534`) / mod `11a5e25ca423` |
| Last tested | VERIFIED on v9.4.0 · darwin-arm64 · Node 22.22.1 · web build in headless Chrome · 2026-12-12 |
| Behavioral checks | `heatmap-shown` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: Netron's `test/models.js` on 11 ONNX test models passes on untouched v9.4.0 and with the mod (no failures added); the models are downloaded the first time |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep tensor-heatmap as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update lutzroeder/netron or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- Netron is made by Lutz Roeder and the Netron contributors (MIT). The request is #65, opened by lutzroeder in 2018 and labelled feature / help wanted, with 17 thumbs-up; goelbenj asked about it again in 2023.
- Earlier related work, read before building this: [#1293](https://github.com/lutzroeder/netron/pull/1293) "Tensor sparsity metric" by kylesayrs (closed 2024) and [#1418](https://github.com/lutzroeder/netron/pull/1418) "Extension to visualize metadata provided externally" by leman31 (closed 2025). Following the maintainer's review notes there, this mod reads tensor values only when you open them (no eager expansion), keeps presentation out of the data model (`Argument`, `Tensor` are untouched; the heatmap is a view class next to `TensorView`), and changes no security settings (the Content-Security-Policy is unchanged).
- The colour map is viridis by Stéfan van der Walt and Nathaniel Smith (matplotlib, CC0), as 11 interpolated stops.
- Upstream: [lutzroeder/netron](https://github.com/lutzroeder/netron.git), MIT; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of lutzroeder/netron and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the lutzroeder/netron project. Made with ModJolt (this line may be removed; licence notices stay).
