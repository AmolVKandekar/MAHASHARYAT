"""Prepare just the game's Marathi speech assets. Requires numpy, scipy and soundfile."""
from pathlib import Path
from math import gcd
import numpy as np
import soundfile as sf
from scipy import signal, ndimage

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'tools' / 'voice-originals'
OUTPUT = ROOT / 'public' / 'audio' / 'dialogues'
SR = 24000

def db(x):
    return 20*np.log10(np.maximum(x, 1e-10))

def amp(x):
    return 10**(x/20)

def resample(data, rate):
    d = gcd(rate, SR)
    return signal.resample_poly(data, SR//d, rate//d)

def clean(y):
    # Remove low rumble and keep a gentle rolloff above the consonant range.
    y = signal.sosfiltfilt(signal.butter(3, [105, 7950], btype='bandpass', fs=SR, output='sos'), y)
    # A short overlapping analysis window avoids chopping syllables. Estimate
    # stationary noise per band from low-energy frames within this recording.
    opts = dict(fs=SR, nperseg=768, noverlap=576, window='hann')
    f, _, spec = signal.stft(y, **opts)
    p = np.abs(spec)**2
    rms = db(np.sqrt(p.sum(axis=0)))
    active = rms > np.percentile(rms, 80) - 30
    floor = np.percentile(p[:,active], 14, axis=1)
    floor = ndimage.gaussian_filter1d(floor, 2.0)
    snr = ndimage.gaussian_filter(p, (.9, 1.1)) / (floor[:,None] + 1e-12)
    # Keep unvoiced consonants. Suppress the noise bed most in gaps and
    # soften broadband, abrasive upper-mid energy on loud PA announcements.
    mask = -9.0 / (1 + snr/4.0)
    mask = ndimage.gaussian_filter(mask, (1.6, 1.9))
    quiet = np.clip((np.percentile(rms, 75) - 16 - rms)/14, 0, 1)
    mask -= 9.0*ndimage.gaussian_filter1d(quiet, 3)[None,:]
    upper = db(np.sqrt(p[(f>=3900)&(f<8000)].sum(axis=0)))
    harsh = np.clip((upper - np.percentile(rms, 75) + 14)*.5, 0, 4)
    mask -= np.outer(np.clip((f-3400)/1600,0,1), ndimage.gaussian_filter1d(harsh, 2))
    contour = np.interp(f,[0,220,410,850,1500,2450,3800,5600,8000,12000],
                          [0,.8,.2,-1.8,-1.2,.2,-.8,-2.4,-5,-10])
    _, out = signal.istft(spec*amp(mask+contour[:,None]), **opts)
    out = out[:len(y)]
    # Level-match speech, leaving room for effects in the game mixer.
    rms = np.sqrt(np.maximum(ndimage.uniform_filter1d(out*out, SR//10), 0))
    out *= amp(-16.8) / np.percentile(rms,75)
    # Smooth look-ahead attenuation handles outliers without hard clipping.
    peaks = ndimage.maximum_filter1d(np.abs(out), size=SR//20)
    env = ndimage.uniform_filter1d(np.minimum(1,amp(-5.5)/np.maximum(peaks,1e-8)),SR//30)
    out *= env
    n = round(.014*SR)
    fade = .5-.5*np.cos(np.linspace(0,np.pi,n))
    out[:n] *= fade
    out[-n:] *= fade[::-1]
    return out

def stats(data):
    blocks = data[:len(data)//1200*1200].reshape(-1,1200)
    hi = signal.sosfilt(signal.butter(3, 5200, btype='highpass', fs=SR, output='sos'),data)
    return np.array([db(np.max(abs(data))),np.percentile(db(blocks.std(1)),75),
                     np.percentile(db(blocks.std(1)),15),db(hi.std())])

def main():
    OUTPUT.mkdir(exist_ok=True,parents=True)
    sources = sorted(SOURCE.glob('*.mp3'))
    assert len(sources) == 16
    before, after = [], []
    for f in sources:
        samples, rate = sf.read(f, always_2d=True)
        src = resample(samples.mean(axis=1),rate)
        data = clean(src)
        dest = OUTPUT / (f.stem+'.wav')
        sf.write(dest, data, SR, subtype='PCM_16')
        actual, rate = sf.read(dest)
        assert rate==SR and len(src)==len(actual) and np.isfinite(actual).all()
        assert abs(actual).max()<.54 and actual[0]==actual[-1]==0
        before.append(stats(src))
        after.append(stats(actual))
    print('16 voices, mono PCM, 24 kHz. Median levels in dBFS for peak, speech, quiet and high band:')
    print('Input ',np.median(before,axis=0).round(1))
    print('Output',np.median(after,axis=0).round(1))
    print('Loudest peak',np.max(after,axis=0)[0].round(1))

if __name__=='__main__':
    main()
