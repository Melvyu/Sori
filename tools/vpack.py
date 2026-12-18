import json, subprocess, os, glob
B=json.load(open('batches.json'))
clips=[]
for i in range(len(B)):
    for t,s,l in json.load(open(f'vraw/n{i}.json')): clips.append((t,i,s,l))
os.makedirs('vpieces',exist_ok=True); os.makedirs('app/voice',exist_ok=True)
for f in glob.glob('app/voice/*'): os.remove(f)
SR=44100
def cut(k,t,i,s,l,slow):
    out=f'vpieces/{"s" if slow else "n"}{k}.wav'
    af='afade=t=in:d=0.01,areverse,afade=t=in:d=0.03,areverse'+(',atempo=0.8' if slow else '')
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(s),'-t',str(l),'-i',f'vraw/n{i}.mp3','-af',af,'-ac','1','-ar',str(SR),out],check=True)
    return out
index={'normal':{},'slow':{}}
GROUP=120
for slow in (False,True):
    key='slow' if slow else 'normal'
    for g in range(0,len(clips),GROUP):
        part=clips[g:g+GROUP]; name=f'{"s" if slow else "n"}{g//GROUP}.mp3'
        lst=open('vpieces/list.txt','w'); t=0.0
        for k,(txt,i,s,l) in enumerate(part):
            w=cut(g+k,txt,i,s,l,slow)
            d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w],capture_output=True,text=True).stdout)
            lst.write(f"file '{os.path.abspath(w)}'\nfile '{os.path.abspath('vpieces/gap.wav')}'\n")
            if txt not in index[key]: index[key][txt]=[name,round(t,3),round(d,3)]
            t+=d+0.15
        lst.close()
        subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t','0.15','vpieces/gap.wav'],check=True) if not os.path.exists('vpieces/gap.wav') else None
        # concat to wav then mp3 (mp3 encoder delay is fixed; measured below)
        subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','vpieces/list.txt','-ac','1','-ar',str(SR),'vpieces/sprite.wav'],check=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i','vpieces/sprite.wav','-ar','22050','-c:a','libmp3lame','-b:a','32k',f'app/voice/{name}'],check=True)
json.dump(index,open('app/voice/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(index['normal']),len(index['slow']))
