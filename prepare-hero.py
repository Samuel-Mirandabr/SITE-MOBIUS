from pathlib import Path
import numpy as np
import cv2
import onnxruntime as ort
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent
source = root.parent / 'DESIGNER' / 'IMAGENS D CARROCEL'
output = root / 'public' / 'landing'
files = sorted(source.iterdir())
session = ort.InferenceSession(str(root / 'u2netp.onnx'), providers=['CPUExecutionProvider'])
for index, path in enumerate(files, 1):
    if index == 3:
        continue
    image = Image.open(path).convert('RGB')
    image.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
    rgb = np.asarray(image)
    small = np.asarray(image.resize((320, 320), Image.Resampling.LANCZOS)).astype(np.float32)
    small /= max(float(small.max()), 1)
    small = (small - np.array([.485,.456,.406],np.float32)) / np.array([.229,.224,.225],np.float32)
    tensor = small.transpose(2,0,1)[None]
    pred = session.run(None, {session.get_inputs()[0].name:tensor})[0][0,0]
    pred = (pred - pred.min()) / max(float(pred.max()-pred.min()), 1e-8)
    mask = cv2.resize(pred, image.size, interpolation=cv2.INTER_CUBIC)
    # Refine the network's estimate using the original image edges.
    gc = np.zeros(mask.shape, np.uint8)
    gc[mask < .10] = cv2.GC_BGD
    gc[mask >= .10] = cv2.GC_PR_BGD
    gc[mask > .48] = cv2.GC_PR_FGD
    gc[mask > .90] = cv2.GC_FGD
    bg = np.zeros((1,65),np.float64)
    fg = np.zeros((1,65),np.float64)
    cv2.grabCut(cv2.cvtColor(rgb,cv2.COLOR_RGB2BGR),gc,None,bg,fg,4,cv2.GC_INIT_WITH_MASK)
    binary = np.where((gc == cv2.GC_FGD)|(gc == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary)
    if count > 1:
        keep = 1 + int(np.argmax(stats[1:,cv2.CC_STAT_AREA]))
        binary = np.where(labels == keep,255,0).astype(np.uint8)
    alpha = cv2.GaussianBlur(binary,(3,3),.65)
    result = Image.fromarray(np.dstack((rgb,alpha)), 'RGBA')
    box = result.getbbox()
    if box:
        result = result.crop(box)
    result.save(output / f'moto-{index}.webp', quality=94, method=6)
    print(index, result.size, flush=True)
