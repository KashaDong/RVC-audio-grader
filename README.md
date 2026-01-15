
# RVC Audio Grader Pro (V2.1)

A production-grade, deterministic audio segmentation and grading tool for RVC dataset preparation.

## 🎵 Pitch-Binned Grading

The V2.1 release introduces **Pitch-Binned Grading**. Instead of comparing all segments globally, the tool now:
1.  **Estimates Pitch:** Analyzes the median F0 of each segment.
2.  **Categorizes into Bins:** Groups segments into zones (Low, Mid, Passaggio, HighMix, High, Unvoiced).
3.  **Grades Relatively:** Calculates A/B/C rankings *within each bin*.

This ensures that a high-pitched "Passaggio" segment is compared against other similar difficult notes, rather than being penalized compared to an easier low-frequency baseline.

### 📐 Default Pitch Bins
- **Low:** < 130 Hz (< C3)
- **Mid:** 130 - 196 Hz (C3 - G3)
- **Passaggio:** 196 - 330 Hz (G3 - E4)
- **HighMix:** 330 - 494 Hz (E4 - B4)
- **High:** > 494 Hz (> B4)
- **Unvoiced:** No stable F0 detected.

## 📂 New Output Structure (Scheme B)
The dataset is now organized into pitch bin subfolders for easier training selection:
```text
OUT/dataset/train/wav/
  Low/A__...wav
  Mid/B__...wav
  Passaggio/A__...wav
  ...
OUT/dataset/rejected/wav/
  ...
```

## 🚀 CLI Usage
```bash
python rvc_audio_grader.py grade --input vocal.wav --outdir my_data
```

---
*Built for the RVC Community. Specialized for difficult vocals.*
