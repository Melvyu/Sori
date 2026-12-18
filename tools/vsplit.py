import sys, json, subprocess, re
i=int(sys.argv[1]); url=sys.argv[2]; kind=sys.argv[3] if len(sys.argv)>3 else 'n'
B=json.load(open('batches.json'))[i]
raw=f'vraw/{kind}{i}.mp3'
if url!='-': subprocess.run(['curl','-s','-o',raw,url],check=True)
dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',raw],capture_output=True,text=True).stdout)
def segs(d,n):
    out=subprocess.run(['ffmpeg','-hide_banner','-i',raw,'-af',f'silencedetect=noise={n}dB:d={d}','-f','null','-'],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',out)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',out)]
    # speech spans between silences
    bounds=[]; t=0.0
    for s,e in zip(st,en+[dur]*(len(st)-len(en))):
        if s-t>0.05: bounds.append((t,s))
        t=e
    if dur-t>0.05: bounds.append((t,dur))
    return bounds
ok=False
for n in (-50,-45,-55,-40,-35,-30,-60):
    for d in (0.45,0.6,0.35,0.7,0.8):
        b=segs(d,n)
        if len(b)==len(B): ok=True; break
    if ok: break
print(i,kind,'items',len(B),'segments',len(b),'d',d,'dur',round(dur,1))
if len(b)==len(B):
    out=[]
    for k,(t,(s,e)) in enumerate(zip(B,b)):
        st=max(0,s-0.1, b[k-1][1]+0.02 if k else 0); en=min(e+0.25, b[k+1][0]-0.05 if k+1<len(b) else dur)
        out.append([t,round(st,3),round(en-st,3)])
    json.dump(out,open(f'vraw/{kind}{i}.json','w'),ensure_ascii=False)
else:
    lens=[round(e-s,2) for s,e in b]; print('lens',lens[:200])
