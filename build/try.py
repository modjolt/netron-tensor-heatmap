"""Try an installed download: netron serves a model, and the page it serves has the heatmap in it."""
import socket, subprocess, sys, time, urllib.request

model = sys.argv[1]
with socket.socket() as s:
    s.bind(('127.0.0.1', 0))
    port = s.getsockname()[1]
print(subprocess.run([sys.executable, '-c', 'import netron; print(netron.__version__)'], check=True, capture_output=True, text=True).stdout.strip(), 'Python', sys.version.split()[0], sys.platform)
server = subprocess.Popen([sys.executable, '-c', 'import netron, sys; netron.main()', '--host', '127.0.0.1', '--port', str(port), model])
try:
    get = lambda path: urllib.request.urlopen(f'http://127.0.0.1:{port}{path}', timeout=10).read()
    for _ in range(60):
        try:
            page = get('/').decode()
            break
        except OSError:
            time.sleep(0.5)
    else:
        raise SystemExit('netron did not start')
    assert '<meta name="version" content="9.4.0">' in page, 'not Netron 9.4.0'
    view = get('/view.js').decode()
    assert 'view.TensorHeatmap = class' in view and 'new view.TensorHeatmap(this._view, tensor)' in view, 'the heatmap is not in the served view.js'
    assert 'sidebar-item-value-heatmap-canvas' in get('/index.html').decode()
    print('ok: netron serves', model, 'with the heatmap on port', port)
finally:
    server.terminate()
    server.wait(10)
