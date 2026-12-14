## Progress checkpoint — December 13, 2026

### Completed
- Private DermaMNIST+ 64 × 64 Kaggle dataset.
- EDA and data preprocessing.
- CNN baseline training (10 epochs).
- CVAE training (30 epochs).
- Learning curves and preliminary conditional image generation.

### Experimental results
- CNN best epoch: 3.
- CNN validation Macro F1: 0.3803.
- CNN Dermatofibroma recall: 0.0.
- CVAE best epoch: 24.
- CVAE validation macro loss: 58.37176.
- CVAE training duration: 66.9 seconds.
- Generated 35 synthetic sample images across seven requested classes.

### Observations
The CVAE training is stable. Generated images exhibit variations in color and lesion shape but remain blurry. Class consistency, memorization and augmentation effectiveness have not yet been evaluated.

### Technical decisions
- PyTorch and Kaggle GPU T4.
- CNN + CVAE + Conditional DCGAN.
- Inverse square-root weighted sampling for generative training.
- React + FastAPI for the final application.
- No U-Net; mention only in future work.
- Official dataset splits preserved.
- Final test evaluation not yet performed.

### Pending verification
- Permanent Kaggle output backups.
- Local notebook and checkpoint backups.
- GitHub synchronization.

### Next step
Phase 6: Create the notebook "MedGen AI - 04 cGAN Training", attach the private DermaMNIST dataset, implement and train the Conditional DCGAN.

No CNN or CVAE retraining is required at this stage.

### Deadlines
- Internal: December 15, 2026, at 23:59.
- Official: December 18, 2026.