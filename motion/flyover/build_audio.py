import os
import subprocess
import numpy as np
from scipy.signal import butter, sosfiltfilt
from scipy.io import wavfile

ROOT = r"C:\projetos\editorial-frontend\motion\flyover"
OUT_DIR = os.path.join(ROOT, "out")
os.makedirs(OUT_DIR, exist_ok=True)

SRC_MP3 = r"C:\projetos\editorial-frontend\assets\audio\trilha-video.mp3"
WHOOSH_WAV = os.path.join(OUT_DIR, "whooshes_stem.wav")
MIX_WAV = os.path.join(OUT_DIR, "audio_mix.wav")

SR = 44100
DUR = 14.5
N = int(round(SR * DUR))

def synth_whoosh(sr, dur_s, peak_pos, f_low, f_high, f_end, pan_start=-0.18, pan_end=0.18, gain=0.18, seed=42):
    """Synthesize a clean, silky cinematic air whoosh (filtered pink-ish noise + subtle sub body)."""
    rng = np.random.default_rng(seed)
    n = int(round(sr * dur_s))
    t = np.linspace(0.0, 1.0, n, endpoint=False)

    # Smooth asymmetrical bell envelope peaking at peak_pos
    env = np.where(
        t < peak_pos,
        np.sin(0.5 * np.pi * (t / peak_pos)) ** 2.1,
        np.sin(0.5 * np.pi * ((1.0 - t) / (1.0 - peak_pos))) ** 1.6,
    )

    # Generate stereo slightly-decorrelated pink-tilted noise
    white_l = rng.standard_normal(n)
    white_r = 0.72 * white_l + 0.69 * rng.standard_normal(n)
    sos_pink = butter(2, 900.0, btype="low", fs=sr, output="sos")
    pink_l = sosfiltfilt(sos_pink, white_l)
    pink_r = sosfiltfilt(sos_pink, white_r)

    # Time-varying bandpass via 3 overlapping frequency bands crossfaded by sweep curve
    # Smooth frequency trajectory: f_low -> f_high at peak -> f_end
    band_lo_l = sosfiltfilt(butter(2, [max(60, f_low * 0.7), f_low * 1.9], btype="band", fs=sr, output="sos"), pink_l)
    band_lo_r = sosfiltfilt(butter(2, [max(60, f_low * 0.7), f_low * 1.9], btype="band", fs=sr, output="sos"), pink_r)

    mid_f = np.sqrt(f_low * f_high)
    band_md_l = sosfiltfilt(butter(2, [mid_f * 0.6, min(sr * 0.45, mid_f * 1.8)], btype="band", fs=sr, output="sos"), white_l) * 0.45
    band_md_r = sosfiltfilt(butter(2, [mid_f * 0.6, min(sr * 0.45, mid_f * 1.8)], btype="band", fs=sr, output="sos"), white_r) * 0.45

    band_hi_l = sosfiltfilt(butter(2, [f_high * 0.55, min(sr * 0.45, f_high * 1.45)], btype="band", fs=sr, output="sos"), white_l) * 0.25
    band_hi_r = sosfiltfilt(butter(2, [f_high * 0.55, min(sr * 0.45, f_high * 1.45)], btype="band", fs=sr, output="sos"), white_r) * 0.25

    # Crossfade weights over time: starts warm/low -> opens bright/airy at peak -> closes softly
    w_hi = np.exp(-0.5 * ((t - peak_pos) / 0.16) ** 2)
    w_md = np.exp(-0.5 * ((t - peak_pos * 0.92) / 0.28) ** 2)
    w_lo = 1.0 - 0.5 * w_hi

    l = (w_lo * band_lo_l + w_md * band_md_l + w_hi * band_hi_l) * env
    r = (w_lo * band_lo_r + w_md * band_md_r + w_hi * band_hi_r) * env

    # Subtle sub-air sine sweep for physical camera motion weight
    freq = np.where(t < peak_pos, f_low * 0.45 + (f_low * 0.35) * (t / peak_pos), f_low * 0.80 - (f_low * 0.45) * ((t - peak_pos) / (1.0 - peak_pos)))
    phase = 2.0 * np.pi * np.cumsum(freq) / sr
    sub = np.sin(phase) * env * 0.08
    l += sub
    r += sub

    # Gentle stereo pan movement
    pan = np.linspace(pan_start, pan_end, n)
    gl = np.cos((pan + 1.0) * 0.25 * np.pi)
    gr = np.sin((pan + 1.0) * 0.25 * np.pi)
    stereo = np.stack([l * gl, r * gr], axis=1)

    peak = np.max(np.abs(stereo)) + 1e-9
    return (stereo / peak) * gain

stem = np.zeros((N, 2), dtype=np.float32)

# Whoosh 1: Rise at 8.66s (silky upward air sweep, 0.78s long, peak right at 8.66s)
w1_dur = 0.78
w1_peak_pos = 0.55
w1 = synth_whoosh(SR, w1_dur, w1_peak_pos, f_low=170, f_high=1350, f_end=240, pan_start=-0.20, pan_end=0.20, gain=0.20, seed=101)
i1 = int(round((8.66 - w1_dur * w1_peak_pos) * SR))
stem[i1 : i1 + len(w1)] += w1

# Whoosh 2: Dive at 9.80s (tighter, sleek rush right into the 9.97s impact, 0.44s long, peak at 9.80s)
w2_dur = 0.44
w2_peak_pos = 0.62
w2 = synth_whoosh(SR, w2_dur, w2_peak_pos, f_low=210, f_high=2100, f_end=150, pan_start=0.18, pan_end=-0.10, gain=0.24, seed=202)
i2 = int(round((9.80 - w2_dur * w2_peak_pos) * SR))
stem[i2 : i2 + len(w2)] += w2

wavfile.write(WHOOSH_WAV, SR, np.clip(stem, -0.98, 0.98))

# Mix trimmed music (start 3.03s -> hit lands cleanly at 9.97s!, duration 14.5s, tiny 60ms fade-in, smooth fade-out 14.0..14.5s) + whoosh stem
fc = (
    "[0:a]atrim=start=3.03:duration=14.5,asetpts=PTS-STARTPTS,"
    "afade=t=in:st=0:d=0.06,afade=t=out:st=14.0:d=0.5[mus];"
    "[1:a]aresample=44100[wh];"
    "[mus][wh]amix=inputs=2:duration=first:normalize=0,"
    "alimiter=limit=0.95:attack=3:release=40[out]"
)
subprocess.run(
    ["ffmpeg", "-y", "-v", "error", "-i", SRC_MP3, "-i", WHOOSH_WAV, "-filter_complex", fc, "-map", "[out]", "-ar", "44100", "-ac", "2", MIX_WAV],
    check=True,
)

# Verify mixed audio levels around 8.66s, 9.80s, 9.97s, and 14.45s
sr_out, data = wavfile.read(MIX_WAV)
xf = data.astype(np.float32) / 32768.0
print(f"MIXED AUDIO: {MIX_WAV} | sr={sr_out} | dur={len(xf)/sr_out:.3f}s | peak={np.max(np.abs(xf)):.3f}")
for ts in [0.5, 5.0, 8.66, 9.80, 9.97, 14.0, 14.45]:
    idx = int(ts * sr_out)
    seg = xf[max(0, idx - 1100) : min(len(xf), idx + 1100)]
    rms = float(np.sqrt(np.mean(seg ** 2)))
    print(f"  t={ts:5.2f}s | rms={rms:.4f} | peak={float(np.max(np.abs(seg))):.4f}")
