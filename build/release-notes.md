Open a weight's values in Netron's sidebar and see them as a heatmap. Try it on your own model, without installing anything, if you have [uv](https://docs.astral.sh/uv/):

```bash
uvx --from https://github.com/modjolt/netron-tensor-heatmap/releases/download/v1/netron-9.4.0+modjolt.1-py3-none-any.whl netron model.onnx
```

The same address works with `pipx install` and `pip install`. This is Netron 9.4.0 with one patch. What it does, its limits and the source are in the [README](https://github.com/modjolt/netron-tensor-heatmap#readme).
