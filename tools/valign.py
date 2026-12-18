# Split a batch using alignment word times: vsplit fallback.
import sys, json, subprocess, re
i=int(sys.argv[1]); words=json.load(open(sys.argv[2])); kind=sys.argv[3] if len(sys.argv)>3 else 'n'
B=json.load(open('batches.json' if kind=='n' else 'batches_slow.json'))[i]
raw=f'vraw/{kind}{i}.mp3'
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',raw],capture_output=True,text=True).stdout)
# item starts: first real word after each break (and the very first word)
starts=[]; new=True
for w in words:
    t=w['text']
    if t.startswith('<break') or t.startswith('time='): new=True; continue
    if w.get('type')!='word': continue
    if new: starts.append(w['start']); new=False
out=subprocess.run(['ffmpeg','-hide_banner','-i',raw,'-af','silencedetect=noise=-50dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
sil=list(zip([float(x) for x in re.findall(r'silence_start: ([\d.]+)',out)],[float(x) for x in re.findall(r'silence_end: ([\d.]+)',out)]+[dur]))
print(i,kind,'items',len(B),'aligned starts',len(starts))
if len(starts)!=len(B): sys.exit(1)
res=[]
for k,(t,a) in enumerate(zip(B,starts)):
    nxt=starts[k+1] if k+1<len(starts) else dur
    cands=[s for s,e in sil if s>a+0.12 and s<nxt]; end=max(cands) if cands else nxt-0.05
    st=max(0,a-0.1); en=min(end+0.25,nxt-0.05)
    res.append([t,round(st,3),round(en-st,3)])
json.dump(res,open(f'vraw/{kind}{i}.json','w'),ensure_ascii=False)
print('ok')
