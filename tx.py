# usage: tx.py in.mp3 out.json  -> [[start,end,text,[token times]]...]
import sherpa_onnx as so,numpy as np,subprocess,sys,json,time,os
from multiprocessing import Pool
D='sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8-2025-11-12/'
W=20;H=18
def init():
    global r; r=so.OfflineRecognizer.from_omnilingual_asr_ctc(model=D+'model.int8.onnx',tokens=D+'tokens.txt',num_threads=1)
def go(a):
    t0,x=a; s=r.create_stream(); s.accept_waveform(16000,x); r.decode_stream(s); return [round(t0,2),''.join(s.result.tokens),[round(t0+t,2) for t in s.result.timestamps],list(s.result.tokens)]
if __name__=='__main__':
    b=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ar','16000','-ac','1','-f','s16le','-'],capture_output=True).stdout
    x=np.frombuffer(b,dtype=np.int16).astype(np.float32)/32768; n=len(x)/16000; lim=float(sys.argv[3]) if len(sys.argv)>3 else n
    J=[(t,x[int(t*16000):int((t+W)*16000)]) for t in np.arange(0,min(n,lim)-1,H)]; t=time.time()
    with Pool(os.cpu_count(),init) as p: R=p.map(go,J,chunksize=1)
    json.dump({'dur':n,'w':R},open(sys.argv[2],'w'),ensure_ascii=False); print(sys.argv[1],n,'x',round(min(n,lim)/(time.time()-t),1))
