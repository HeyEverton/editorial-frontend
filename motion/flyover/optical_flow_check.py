import json
import subprocess
import numpy as np
from scipy.signal import fftconvolve

OUT_DIR = r"C:\projetos\editorial-frontend\motion\flyover\out"
MP4 = rf"{OUT_DIR}\preview_30fps.mp4"
CAM_LOG = rf"{OUT_DIR}\cam_log_30fps.json"

# 1. Analytical camera trajectory check (exact derivatives)
with open(CAM_LOG, "r", encoding="utf-8") as f:
    cams = json.load(f)

print("=== 1. ANALYTICAL CAMERA CHECK (Flight 0.00s .. 7.75s) ===")
flight_dips = []
flight_zoom_ins = []
prev_vy = 0.0
for i in range(1, len(cams)):
    c0, c1 = cams[i - 1], cams[i]
    dt = c1["t"] - c0["t"]
    vy = (c1["lookY"] - c0["lookY"]) / dt
    dD = (c1["D"] - c0["D"]) / dt
    t = c1["t"]
    if 0.05 <= t <= 7.25:
        # Speed down the page must never dip during ramp-up & cruise (0..7.25s)
        if vy < prev_vy - 1.5 and t < 7.20:
            flight_dips.append((round(t, 3), round(prev_vy, 1), round(vy, 1)))
    if 0.0 <= t <= 7.75:
        # Distance must never decrease (never turn into a zoom-in during flight)
        if dD < -1e-4:
            flight_zoom_ins.append((round(t, 3), round(dD, 3)))
    prev_vy = vy

print(f"Analytical speed dips (0..7.25s): {len(flight_dips)} {flight_dips[:5]}")
print(f"Analytical zoom-ins (0..7.75s):   {len(flight_zoom_ins)} {flight_zoom_ins[:5]}")

# Print key speed samples
for ts in [0.033, 0.30, 0.60, 0.90, 1.25, 1.43, 1.60, 2.50, 4.00, 5.50, 7.00, 7.30, 7.75, 8.00, 8.20]:
    idx = min(len(cams) - 1, max(1, int(round(ts * 30))))
    c0, c1 = cams[idx - 1], cams[idx]
    vy = (c1["lookY"] - c0["lookY"]) / (c1["t"] - c0["t"])
    dD = (c1["D"] - c0["D"]) / (c1["t"] - c0["t"])
    print(f"  t={c1['t']:5.2f}s | lookY={c1['lookY']:7.1f} | vy={vy:6.1f} px/s | D={c1['D']:7.1f} | dD/dt={dD:+6.1f} px/s")

# 2. Pixel-level Optical Flow check on rendered 30fps preview video (0.0s .. 8.2s)
# Decode grayscale downscaled to 480x384 (1/3 scale) for fast, high-SNR phase correlation & radial divergence!
W, H = 480, 384
cmd = [
    "ffmpeg", "-v", "error", "-i", MP4,
    "-t", "8.3",
    "-vf", f"scale={W}:{H},format=gray",
    "-f", "rawvideo", "-pix_fmt", "gray", "-"
]
raw = subprocess.check_output(cmd)
n_frames = len(raw) // (W * H)
frames = np.frombuffer(raw[: n_frames * W * H], dtype=np.uint8).reshape((n_frames, H, W)).astype(np.float32)
print(f"\n=== 2. PIXEL OPTICAL FLOW CHECK ({n_frames} frames @ 30fps, {W}x{H}) ===")

def phase_corr_shift(img1, img2):
    # Hanning window to avoid edge leakage
    wy = np.hanning(img1.shape[0])[:, None]
    wx = np.hanning(img1.shape[1])[None, :]
    a = (img1 - img1.mean()) * wy * wx
    b = (img2 - img2.mean()) * wy * wx
    if a.std() < 1.0 or b.std() < 1.0:
        return 0.0, 0.0, 0.0
    fa = np.fft.rfft2(a)
    fb = np.fft.rfft2(b)
    cross = fa * np.conj(fb)
    denom = np.abs(cross) + 1e-6
    r = np.fft.irfft2(cross / denom, s=a.shape)
    r = np.fft.fftshift(r)
    peak_idx = np.unravel_index(np.argmax(r), r.shape)
    py, px = peak_idx
    conf = float(r[py, px])
    # Subpixel quadratic refinement around peak
    cy, cx = r.shape[0] // 2, r.shape[1] // 2
    dy = float(py - cy)
    dx = float(px - cx)
    if 1 <= py < r.shape[0] - 1:
        dy += 0.5 * (r[py - 1, px] - r[py + 1, px]) / (r[py - 1, px] - 2 * r[py, px] + r[py + 1, px] + 1e-9)
    if 1 <= px < r.shape[1] - 1:
        dx += 0.5 * (r[py, px - 1] - r[py, px + 1]) / (r[py, px - 1] - 2 * r[py, px] + r[py, px + 1] + 1e-9)
    # Positive dy means img2 shifted UP relative to img1 (camera moving DOWN page!)
    return dy, dx, conf

# Measure vertical flow on sharp central band (y=110..260, x=120..360) and horizontal divergence between left & right strips
vy_series = []
div_x_series = []
for f in range(n_frames - 1):
    t = f / 30.0
    # Central sharp strip for vertical page glide velocity
    c1 = frames[f, 110:250, 120:360]
    c2 = frames[f + 1, 110:250, 120:360]
    dy, dx, conf = phase_corr_shift(c1, c2)

    # Left vs Right horizontal shift on central sharp band to check zoom direction:
    # As camera zooms OUT (D increases), left edge shifts RIGHT (dx_left < 0 in img1->img2) and right edge shifts LEFT!
    # Wait: in phase_corr_shift(a, b), shift = pos_in_a - pos_in_b.
    # If point moves RIGHT (x_b > x_a), dx = x_a - x_b < 0.
    # If point moves LEFT  (x_b < x_a), dx = x_a - x_b > 0.
    # So zoom-OUT (shrinking toward center): left moves right (dx_L < 0), right moves left (dx_R > 0) => (dx_R - dx_L) > 0!
    # Wait: ALSO foreshortening as page moves UP toward top of screen shrinks horizontal width! So both flight + zoom-out give dx_R - dx_L > 0!
    l1, l2 = frames[f, 120:240, 80:220], frames[f + 1, 120:240, 80:220]
    r1, r2 = frames[f, 120:240, 260:400], frames[f + 1, 120:240, 260:400]
    _, dx_l, cl = phase_corr_shift(l1, l2)
    _, dx_r, cr = phase_corr_shift(r1, r2)

    # Scale dy back to full 1440x1152 screen px/s (x3 scale * 30 fps)
    screen_vy = dy * 3.0 * 30.0
    shrink_rate = (dx_r - dx_l) * 3.0 * 30.0
    vy_series.append((t, screen_vy, conf))
    div_x_series.append((t, shrink_rate, min(cl, cr)))

# Print binned optical flow summary every 0.5s
print("Time window | Median screen vy (px/s) | Min screen vy | Horizontal shrink (px/s, >0 = no zoom-in)")
for start in np.arange(0.0, 8.0, 0.5):
    vys = [v for (t, v, c) in vy_series if start <= t < start + 0.5 and c > 0.06]
    divs = [d for (t, d, c) in div_x_series if start <= t < start + 0.5 and c > 0.05]
    if vys:
        print(f" {start:4.1f}-{start+0.5:4.1f}s | {np.median(vys):23.1f} | {np.min(vys):13.1f} | {np.median(divs) if divs else 0.0:+10.1f}")
    else:
        print(f" {start:4.1f}-{start+0.5:4.1f}s | (low texture contrast)")

# Check cruise window 1.7..7.2s for any optical-flow reversal or severe dip
cruise_vys = [(t, v) for (t, v, c) in vy_series if 1.7 <= t <= 7.2 and c > 0.08]
reversals = [(round(t, 2), round(v, 1)) for (t, v) in cruise_vys if v < 100.0]
zoom_in_frames = [(round(t, 2), round(d, 1)) for (t, d, c) in div_x_series if 0.2 <= t <= 7.7 and c > 0.08 and d < -25.0]
print(f"\nCruise flow dips (<100 px/s, 1.7..7.2s): {len(reversals)} {reversals[:5]}")
print(f"Zoom-in anomalies (shrink < -25 px/s):   {len(zoom_in_frames)} {zoom_in_frames[:5]}")
print("OPTICAL_FLOW_VERDICT:", "PASS" if (len(flight_dips) == 0 and len(flight_zoom_ins) == 0 and len(reversals) == 0) else "CHECK")
