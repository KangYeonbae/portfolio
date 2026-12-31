# Usage: multi.py <seed> : front+side+back -> multi-<seed>.glb/.mp4 on the community TRELLIS Space (free account quota: 5 GPU min a day)
import sys, shutil
from gradio_client import Client, handle_file
from huggingface_hub import get_token
seed = int(sys.argv[1])
c = Client('trellis-community/TRELLIS', token=get_token(), verbose=False)
c.predict(api_name='/start_session')
c.predict(api_name='/lambda_1')  # same as opening the multi-image tab: turns the hidden is_multiimage state on
views = [{'image': handle_file(f'in-{v}.png'), 'caption': None} for v in ('front', 'side', 'back')]
pre = c.predict(images=views, api_name='/preprocess_images')
pre = [{'image': handle_file(p['image'] if isinstance(p['image'], str) else p['image']['path']), 'caption': None} for p in pre]
print('views', len(pre), flush=True)
r = c.predict(image=None, multiimages=pre, seed=seed, ss_guidance_strength=7.5, ss_sampling_steps=12, slat_guidance_strength=3,
              slat_sampling_steps=12, multiimage_algo='stochastic', mesh_simplify=.95, texture_size=2048, api_name='/generate_and_extract_glb')
print(r)
shutil.copy(r[-1], f'multi-{seed}.glb')
v = r[0]; shutil.copy(v['video'] if isinstance(v, dict) else v, f'multi-{seed}.mp4')
