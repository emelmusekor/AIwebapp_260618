"""숫자 인식 신경망(784-128-10)을 MNIST로 학습해 8비트 가중치 파일을 만든다.

준비: https://storage.googleapis.com/cvdf-datasets/mnist/ 의 네 파일(.gz)을 한 폴더에 받는다.
실행: OPENBLAS_NUM_THREADS=1 python train_digit_mlp.py <MNIST 폴더>
결과: app/public/models/digit-mlp.bin, app/src/simulations/digit/model-meta.json
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np

HIDDEN = 128
EPOCHS = 24
APP = Path(__file__).resolve().parent.parent


def load(folder, name, offset):
    with gzip.open(Path(folder) / f"{name}.gz") as f:
        return np.frombuffer(f.read(), np.uint8, offset=offset)


def augment(x, rng):
    """돌리기, 크기, 기울이기, 굵기를 조금씩 바꾼 뒤 무게 중심을 가운데로 옮긴다."""
    n = len(x)
    img = np.zeros((n, 30, 30), np.float32)
    img[:, 1:29, 1:29] = x.reshape(n, 28, 28)
    yy, xx = np.mgrid[0:28, 0:28].astype(np.float32).reshape(2, 1, 784) - 13.5

    def pick(low, high):
        return rng.uniform(low, high, (n, 1)).astype(np.float32)

    angle = pick(-0.26, 0.26)
    c, s = np.cos(angle), np.sin(angle)
    u = (c * xx - s * yy) / pick(0.82, 1.18) + pick(-0.25, 0.25) * yy + pick(13.3, 15.7)
    v = (s * xx + c * yy) / pick(0.85, 1.15) + pick(13.3, 15.7)
    u = np.clip(u, 0, 28.999, out=u)
    v = np.clip(v, 0, 28.999, out=v)
    ui, vi = u.astype(np.int32), v.astype(np.int32)
    u -= ui
    v -= vi
    at = vi * 30 + ui + np.arange(n, dtype=np.int32)[:, None] * 900
    flat = img.ravel()
    top = flat.take(at) * (1 - u) + flat.take(at + 1) * u
    bottom = flat.take(at + 30) * (1 - u) + flat.take(at + 31) * u
    out = top * (1 - v) + bottom * v
    gamma = np.exp(rng.uniform(-0.6, 0.6, (n, 1))).astype(np.float32)
    return np.clip(out, 0, 1, out=out) ** gamma


def forward(x, p):
    h = np.maximum(x @ p[0] + p[2], 0)
    return h, h @ p[1] + p[3]


def accuracy(x, y, p):
    return float((forward(x, p)[1].argmax(1) == y).mean())


def main(folder):
    rng = np.random.default_rng(1)
    x = load(folder, "train-images-idx3-ubyte", 16).reshape(-1, 784).astype(np.float32) / 255
    y = load(folder, "train-labels-idx1-ubyte", 8).astype(np.int64)
    tx = load(folder, "t10k-images-idx3-ubyte", 16).reshape(-1, 784).astype(np.float32) / 255
    ty = load(folder, "t10k-labels-idx1-ubyte", 8).astype(np.int64)

    p = [rng.normal(0, np.sqrt(2 / 784), (784, HIDDEN)).astype(np.float32),
         rng.normal(0, np.sqrt(2 / HIDDEN), (HIDDEN, 10)).astype(np.float32),
         np.zeros(HIDDEN, np.float32), np.zeros(10, np.float32)]
    m = [np.zeros_like(a) for a in p]
    v = [np.zeros_like(a) for a in p]
    step, batch = 0, 128
    for epoch in range(EPOCHS):
        order = rng.permutation(len(x))
        ax = np.concatenate([augment(x[order[i:i + 5000]], rng) for i in range(0, len(x), 5000)])
        ay = y[order]
        lr = 0.002 * 0.5 * (1 + np.cos(np.pi * epoch / EPOCHS)) + 1e-5
        for i in range(0, len(x), batch):
            bx, by = ax[i:i + batch], ay[i:i + batch]
            h, z = forward(bx, p)
            z = z - z.max(1, keepdims=True)
            q = np.exp(z)
            q /= q.sum(1, keepdims=True)
            q[np.arange(len(by)), by] -= 1
            q /= len(by)
            dh = (q @ p[1].T) * (h > 0)
            g = [bx.T @ dh + 1e-5 * p[0], h.T @ q + 1e-5 * p[1], dh.sum(0), q.sum(0)]
            step += 1
            for k in range(4):
                m[k] = 0.9 * m[k] + 0.1 * g[k]
                v[k] = 0.999 * v[k] + 0.001 * g[k] ** 2
                p[k] -= lr * (m[k] / (1 - 0.9 ** step)) / (np.sqrt(v[k] / (1 - 0.999 ** step)) + 1e-8)
        print(epoch + 1, f"{accuracy(tx, ty, p):.4f}", flush=True)

    # 8비트로 줄이기. 층마다 가장 큰 값을 127로 둔다.
    scales = [float(np.abs(p[k]).max() / 127) for k in (0, 1)]
    q = [np.round(p[k] / scales[k]).astype(np.int8) for k in (0, 1)]
    small = [q[0].astype(np.float32) * scales[0], q[1].astype(np.float32) * scales[1], p[2], p[3]]
    acc = accuracy(tx, ty, small)
    print("8비트 시험 정확도", acc)

    out = APP / "public" / "models" / "digit-mlp.bin"
    with open(out, "wb") as f:
        # 가중치는 입력(또는 숨은 뉴런) 번호가 바깥, 다음 층 번호가 안쪽 순서
        f.write(q[0].tobytes())
        f.write(q[1].tobytes())
        f.write(p[2].astype("<f4").tobytes())
        f.write(p[3].astype("<f4").tobytes())
    meta = {"hidden": HIDDEN, "scales": scales, "testCorrect": int(round(acc * len(ty))), "testTotal": len(ty)}
    meta_path = APP / "src" / "simulations" / "digit" / "model-meta.json"
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    meta_path.write_text(json.dumps(meta), encoding="utf-8")
    print(out.stat().st_size, "bytes", meta)


if __name__ == "__main__":
    main(sys.argv[1])
