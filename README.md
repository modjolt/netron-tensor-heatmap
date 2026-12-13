# Netron: see weights as a heatmap

> **Official ModJolt catalog mod.**

A heatmap of tensor values in [Netron](https://github.com/lutzroeder/netron) **v9.4.0**: open a weight's values in the sidebar and see the whole matrix as a colour plot, so dead, saturated or odd weights stand out at a glance.

![Netron with a small generated model: the Tensor Properties sidebar shows a convolution weight's values and, under them, an 8 by 25 viridis heatmap with a min and max legend (synthetic data)](images/conv-weight.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.3 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Not yet verified | Tried by the maintainers, not verified yet: in a Debian 13 VM, 0.4.0-rc.2's isolated install (npm ci, then npm install --no-package-lock) failed without an error message. |

Build notes: Node.js 22. Builds the app before its checks.

For Linux: paste this into Claude Code on a Linux machine. This mod is not yet verified on Linux; browser checks of someone else's mods are verified there only in the maintainers' virtual machines, never on real hardware. On a Mac it stops after your approval (see above).

```text
Give me lutzroeder/netron with this exact mod: https://github.com/modjolt/netron-tensor-heatmap/tree/d8085f4bded30b18dea93c634ae960d5685998de/tensor-heatmap and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the Netron version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `d8085f4bded30b18dea93c634ae960d5685998de`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** When you open a weight's values in Tensor Properties (or expand an input in Node Properties), a heatmap appears under the values text: 1D as a strip, 2D as rows × columns, higher ranks as dim 0 × the other dimensions flattened, with a label saying which. Viridis colour scale with a min/max legend; above 256 × 256 cells it shows block means and says so; very large tensors get a one-line note instead. Values are still read only when you open them, the data model and Content-Security-Policy are untouched, and the graph and sidebars are byte-identical to stock (checked). Checked in headless Chrome against the web build with a generated 4 × 4 Gemm fixture: exact grid, the min and max cells in the scale's end colours, and the right legend. Quantized tensors are drawn from stored values; web build only, not the desktop app. Netron releases very often, so this pin will be updated often. It answers [netron#65](https://github.com/lutzroeder/netron/issues/65); there is no open PR for it.

**[What it changes, its checks and evidence →](tensor-heatmap/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/netron-tensor-heatmap%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the Netron project; the code change follows Netron's MIT licence ([UPSTREAM-LICENSE](tensor-heatmap/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Netron, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
