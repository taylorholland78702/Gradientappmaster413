"""Packs YAMNet (Google, Apache 2.0) into public/listen/ear.bin, the small file src/app/utils/listen/ear.ts reads.

    python scripts/build-ear.py yamnet.h5

yamnet.h5 comes from https://storage.googleapis.com/audioset/yamnet.h5. Needs numpy and h5py. What it changes: batch
normalization is folded into the weights, the weights are rounded to 8 bits (one scale per output), and only the classes
Listen uses are kept.
"""
import sys
import h5py
import numpy as np

KEEP = list(range(0, 36)) + list(range(61, 65)) + list(range(132, 277)) + [494]   # voices, crowds, music, silence
EPS = 1e-4

h = h5py.File(sys.argv[1], 'r')
get = lambda name: np.array(h[f'{name}'], np.float32)
floats, ints = [], []

def add(w, bias):
    """w has its outputs on the last axis."""
    flat = w.reshape(-1, w.shape[-1])
    scale = np.maximum(np.abs(flat).max(0), 1e-9) / 127
    ints.append(np.clip(np.round(flat / scale), -127, 127).astype(np.int8).ravel())
    floats.extend([scale.astype('<f4'), bias.astype('<f4')])

def layer(path, kernel):
    p = f'{path}/{path}'
    k = get(f'{p}/{kernel}:0')
    if kernel == 'depthwise_kernel':
        k = k[..., 0]
    beta, mean, var = (get(f'{path}/bn/{path}/bn/{n}:0') for n in ('beta', 'moving_mean', 'moving_variance'))
    g = 1 / np.sqrt(var + EPS)
    add(k * g, beta - mean * g)

layer('layer1/conv', 'kernel')
for i in range(2, 15):
    layer(f'layer{i}/depthwise_conv', 'depthwise_kernel')
    layer(f'layer{i}/pointwise_conv', 'kernel')
add(get('logits/logits/kernel:0')[:, KEEP], get('logits/logits/bias:0')[KEEP])

f = np.concatenate(floats)
with open('public/listen/ear.bin', 'wb') as out:
    out.write(b'EAR1' + np.array([len(f), len(KEEP)], '<u4').tobytes() + f.tobytes() + np.concatenate(ints).tobytes())
print('classes', len(KEEP), 'bytes', 12 + f.nbytes + sum(i.nbytes for i in ints))
