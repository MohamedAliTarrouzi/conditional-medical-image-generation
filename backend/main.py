from contextlib import asynccontextmanager
from pathlib import Path
from io import BytesIO
import base64
import secrets
import logging
import torch
from PIL import Image
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Literal
from src.models.cvae import CVAE
from src.models.cgan import Generator

ROOT = Path(__file__).resolve().parents[1]
DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
CLASSES = ['AKIEC', 'BCC', 'BKL', 'DF', 'MEL', 'NV', 'VASC']
DISCLAIMER = 'Research only. Requested class is not medically verified. Not for diagnosis or treatment.'
MODELS = {}
SPECS = {'cvae': (CVAE, 'cvae_best.pth', 'model_state_dict'),
         'cgan': (Generator, 'cgan_v2.1_final.pth', 'generator_state_dict')}

@asynccontextmanager
async def lifespan(app):
    MODELS.clear()
    for name, (cls, filename, key) in SPECS.items():
        try:
            checkpoint = torch.load(ROOT / 'checkpoints' / filename, map_location='cpu', weights_only=True)
            model = cls(latent_dim=128, num_classes=7)
            model.load_state_dict(checkpoint[key], strict=True)
            MODELS[name] = model.to(DEVICE).eval().requires_grad_(False)
        except Exception:
            logging.exception('Could not load %s', name)
    yield
    MODELS.clear()

app = FastAPI(title='MedGen AI', version='1.0.0', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=['http://localhost:5173', 'http://127.0.0.1:5173'], allow_methods=['GET','POST'], allow_headers=['Content-Type'])

class GenerationRequest(BaseModel):
    model: Literal['cvae','cgan']
    class_id: int = Field(ge=0, le=6, strict=True)
    count: int = Field(default=4, ge=1, le=32, strict=True)
    seed: int | None = Field(default=None, ge=0, le=4294967295, strict=True)

@app.get('/api/health')
def health():
    return {'status': 'ready' if len(MODELS)==2 else 'degraded', 'device': str(DEVICE), 'models': {name: name in MODELS for name in SPECS}}

@app.get('/api/classes')
def classes():
    return [{'id': i, 'name': name} for i, name in enumerate(CLASSES)]

@app.post('/api/generate')
def generate(req: GenerationRequest):
    model = MODELS.get(req.model)
    if model is None:
        raise HTTPException(503, 'Requested model checkpoint is unavailable. Check server logs.')
    seed = req.seed if req.seed is not None else secrets.randbits(32)
    # Local CPU RNG avoids changing global RNG and shares latent inputs across models.
    rng = torch.Generator(device='cpu').manual_seed(seed)
    z = torch.randn((req.count,128), generator=rng).to(DEVICE)
    labels = torch.full((req.count,), req.class_id, dtype=torch.long, device=DEVICE)
    with torch.inference_mode():
        x = model.decode(z,labels) if req.model == 'cvae' else (model(z,labels)+1)/2
        if x.shape != (req.count,3,64,64) or not torch.isfinite(x).all():
            raise HTTPException(500, 'Invalid model output')
        pixels = (x.clamp(0,1)*255).round().to(torch.uint8).permute(0,2,3,1).cpu().numpy()
    images = []
    for i, pixel in enumerate(pixels):
        buffer = BytesIO()
        Image.fromarray(pixel).save(buffer, format='PNG')
        images.append({'filename': f'{req.model}_{CLASSES[req.class_id]}_{seed}_{i+1}.png', 'data_url': 'data:image/png;base64,'+base64.b64encode(buffer.getvalue()).decode('ascii')})
    return {'model': req.model, 'class_id': req.class_id, 'requested_class': CLASSES[req.class_id], 'seed':seed, 'count':req.count, 'images':images, 'disclaimer': DISCLAIMER}

@app.get('/api/metrics')
def metrics():
    rows = [('E1','Real only',73.92,50.74,47.95,0,0),('E2','Classical augmentation',75.06,51.76,52.93,21.74,20.83),('E3','CVAE augmentation',73.17,45.40,47.47,17.39,17.02),('E4','cGAN augmentation',73.77,46.11,45.66,4.35,4.65),('E5','CVAE synthetic only',62.74,32.61,22.94,0,0),('E6','cGAN synthetic only',57.81,26.21,21.63,0,0)]
    keys = ['experiment','method','accuracy','balanced_accuracy','macro_f1','df_recall','df_f1']
    return {'unit':'percent','test_size':2005,'df_support':23,'experiments':[dict(zip(keys,r)) for r in rows], 'memorization':{'methods':['classical','cvae','cgan'],'sample_count_per_method':80,'exact_training_copies':[0,0,0],'median_pixel_rmse':[0.0588,0.0587,0.0801],'median_cnn_cosine_distance':[0.0024,0.0167,0.0175],'median_shortlisted_ssim':[0.6597,0.7777,0.3650],'maximum_shortlisted_ssim':[0.9063,0.8839,0.5120]},'conditioning_pixel_sensitivity_percent':{'cvae':1.77,'cgan':6.80},'limitations':'Single seed; 23 DF test images; no clinical or privacy guarantee; memorization audit covers original DF candidates only.'}
