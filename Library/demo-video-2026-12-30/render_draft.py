#!/usr/bin/env python3
"""Render a captioned ClearLine draft from recorded simulated-call transcripts."""
import json, math, subprocess, wave, html, re, os, argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ap = argparse.ArgumentParser()
ap.add_argument("--transcripts", default=str(HERE / "transcripts.json"))
ap.add_argument("--record", default=str(HERE / "saved-intake.json"))
ap.add_argument("--output", default=str(HERE.parent / "twilio-clearline-demo-draft.mp4"))
args = ap.parse_args()
T = json.loads(Path(args.transcripts).read_text())
R = json.loads(Path(args.record).read_text())
WORK = HERE / "render-cache"
WORK.mkdir(exist_ok=True)
W, H, FPS, SR = 1280, 720, 12, 22050

def fontpath(pattern):
    return subprocess.check_output(["fc-match", "-f", "%{file}", pattern], text=True).strip()
REG = fontpath("DejaVu Sans")
BOLD = fontpath("DejaVu Sans:bold")
fonts = {}
def F(size, bold=False):
    k=(size,bold)
    if k not in fonts: fonts[k]=ImageFont.truetype(BOLD if bold else REG,size)
    return fonts[k]

INK="#111827"; NAVY="#102a56"; BLUE="#1246b8"; TEAL="#064e45"
def wrap(d,text,font,width):
    lines=[]; line=""
    for word in text.split():
        t=(line+" "+word).strip()
        if d.textlength(t,font=font)<=width: line=t
        else:
            if line: lines.append(line)
            line=word
    if line: lines.append(line)
    return lines

def run(cmd):
    subprocess.run([str(c) for c in cmd],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)

def events(name):
    out=[]; keys=[]
    for e in T["scenarios"][name]:
        if e["from"]=="caller":
            if e["type"]=="dtmf":
                if e["digit"].isdigit() and name=="keypad" and len(keys)<10:
                    keys.append(e["digit"]); continue
                if e["digit"]=="#":
                    out.append(("keypad","".join(keys)+" then #")); continue
                out.append(("keypad","Pressed "+e["digit"])); continue
            if e["type"]=="interrupt":
                out.append(("interrupt","The caller interrupts ClearLine.")); continue
            out.append(("caller",e["voicePrompt"]))
        elif e.get("type")=="text":
            out.append(("clearline",e["token"]))
    return out

HAPPY=events("happy"); ES=events("spanish"); KP=events("keypad")
INT=events("interrupt"); SAFE=events("safety"); PER=events("person")
greeting=re.search(r'welcomeGreeting="([^"]*)"',T["twiml"]).group(1)
greeting=html.unescape(greeting)

def find(ev, text, who=None):
    for w,t in ev:
        if text.lower() in t.lower() and (who is None or w==who): return (w,t)
    raise KeyError(text)

scenes=[]
def add(part,kind,section,speaker="",text="",spoken=None,lang="en",duration=None,rows=None):
    scenes.append(dict(part=part,kind=kind,section=section,speaker=speaker,text=text,
                       spoken=text if spoken is None else spoken,lang=lang,duration=duration,rows=rows or []))
def turn(section, pair, short=None, lang="en"):
    w,t=pair
    add("call","talk",section,w,t,spoken=short if short is not None else t,lang=lang)

# Start directly in the simulated call.
turn("A phone call, without a phone menu",("clearline","Thanks for calling ClearLine, the intake line. I'm an automated assistant, not a lawyer, and I can't give legal advice."))
turn("Safety comes first",("clearline","Are you safe to talk right now?"))
turn("Safety comes first",find(HAPPY,"Yes, I can talk."))
turn("Names confirmed aloud",find(HAPPY,"What is your full name?"))
turn("Names confirmed aloud",find(HAPPY,"My name is Maria Lopez"))
turn("Names confirmed aloud",find(HAPPY,"No, it's L O P E Z"),short="No, it's L, O, P, E, Z.")
turn("Callback number read back",find(HAPPY,"seven one nine"))
turn("Callback number read back",find(HAPPY,"I have 7 1 9"))
turn("Callback number read back",find(HAPPY,"Yes that's right"))

turn("Interrupt, repeat, or slow down",find(INT,"What is your full name?"))
turn("Interrupt, repeat, or slow down",INT[2])
turn("Interrupt, repeat, or slow down",find(INT,"Dana Whitfield","caller"))
turn("Interrupt, repeat, or slow down",find(INT,"Repeat","caller"))
turn("Interrupt, repeat, or slow down",INT[5],short="I heard Dana Whitfield. Is that right?")
turn("Interrupt, repeat, or slow down",find(INT,"Slow down","caller"))
turn("Interrupt, repeat, or slow down",find(INT,"Okay, I'll slow down."),short="Okay, I'll slow down.")

turn("Describe the problem in your own words",find(HAPPY,"El Paso County"))
turn("Describe the problem in your own words",find(HAPPY,"What kind of help"),short="What kind of help do you need?")
turn("Describe the problem in your own words",("caller","Housing"))
turn("Describe the problem in your own words",find(HAPPY,"My landlord gave me"))
turn("Describe the problem in your own words",find(HAPPY,"Please call me in the afternoon"))
readback=find(HAPPY,"Let me read that back.")
turn("Nothing is sent before confirmation",readback,short="Let me read that back. Is all of that correct?")
turn("Nothing is sent before confirmation",HAPPY[-2])
turn("Nothing is sent before confirmation",HAPPY[-1],short=HAPPY[-1][1].split("A staff member")[0].replace(",",""))

add("call","staff","Staff receive a structured intake","",f"Staff see a saved intake, reference {R['reference']}.",
    spoken="Staff see a saved, structured intake, ready for a callback.")

turn("English and Spanish in the same call",ES[0],lang="es")
turn("English and Spanish in the same call",find(ES,"¿Puede hablar"),short="Gracias por llamar a ClearLine. ¿Puede hablar con seguridad ahora?",lang="es")
turn("English and Spanish in the same call",find(ES,"José Ramírez","clearline"),lang="es")

turn("Keypad backup",find(KP,"No, use a different number"))
turn("Keypad backup",next(e for e in KP if e[0]=="keypad"))
turn("Keypad backup",find(KP,"I have 7 1 9"))
k0=[e for e in KP if e[0]=="keypad"][-1]
turn("Keypad backup",k0)

turn("Safety and human support",SAFE[0])
turn("Safety and human support",SAFE[1],short="Your safety comes first. If you are in danger right now, please hang up and call 9 1 1. You can also call or text 9 8 8.")
turn("Safety and human support",find(PER,"talk to a person","caller"))
turn("Safety and human support",PER[-1],short="Of course. I'll mark your intake so a staff member calls you back.")

add("outro","architecture","How ClearLine works","clearline",
    "Twilio ConversationRelay handles speech, voice, and turn-taking. ClearLine handles the intake.",
    spoken="Twilio ConversationRelay handles speech, voice, and turn-taking. ClearLine handles the intake. ClearLine: a phone line people can actually talk to.")

def audio_for(i,s):
    path=WORK/f"a{i:03d}.wav"
    spoken=s["spoken"]
    if spoken:
        voice="es-us" if s["lang"]=="es" else ("en-us+f3" if s["speaker"]=="caller" else "en-us")
        if spoken=="Keypad": pass
        rate=185 if s["speaker"]=="caller" else 178
        if s["lang"]=="es" and s["speaker"]=="caller": voice="es-us+f3"
        run(["espeak-ng","-v",voice,"-s",str(rate),"-a",150,"-w",str(path),spoken])
    else:
        with wave.open(str(path),"wb") as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(b"")
    conv=WORK/f"c{i:03d}.wav"
    run(["ffmpeg","-y","-i",str(path),"-ar",str(SR),"-ac","1","-c:a","pcm_s16le",str(conv)])
    with wave.open(str(conv),"rb") as w: data=w.readframes(w.getnframes())
    return data

pcm=[]
for i,s in enumerate(scenes):
    data=audio_for(i,s)
    ad=len(data)/2/SR
    reading=max(1.6,min(5.5,len(s["text"].split())/3.5)) if not s["spoken"] else 1.2
    if s["speaker"]=="keypad": reading=2.8
    if s["speaker"]=="interrupt": reading=1.7
    if s["kind"]=="staff": reading=5
    if s["text"].startswith("Let me read that back"): reading=6.5
    dur=max(ad+0.35,reading)
    frames=math.ceil(dur*FPS); dur=frames/FPS
    data=data+b"\0"*(round(dur*SR)*2-len(data))
    s["frames"]=frames;s["dur"]=dur;pcm.append(data)

total=sum(s["dur"] for s in scenes)
print("Duration:",round(total,2),flush=True)
if total>=180: raise SystemExit("Video is too long; shorten before rendering.")

def base(s,progress=0,real=False):
    im=Image.new("RGB",(W,H),"#ffffff");d=ImageDraw.Draw(im)
    # Light, high-contrast canvas with restrained animated decorative shapes.
    shift=int(40*math.sin(progress*math.pi))
    d.ellipse((1030+shift,-210,1510+shift,270),fill="#e3efff")
    d.ellipse((-190,510-shift,150,850-shift),fill="#fff3cc")
    d.rounded_rectangle((42,28,92,78),radius=14,fill=BLUE)
    # Speech mark
    for j,hh in enumerate([12,26,36,22,12]):
        x=53+j*7
        d.line((x,53-hh/2,x,53+hh/2),fill="white",width=4)
    d.text((106,30),"ClearLine",font=F(38,True),fill=NAVY)
    label="DRAFT — SIMULATED CALL" if s["part"]=="call" else "CLEARLINE DEMO"
    tw=d.textlength(label,font=F(19,True))
    d.rounded_rectangle((W-42-tw-32,34,W-42,72),radius=19,fill="#fff0b3",outline="#6b4e00",width=2)
    d.text((W-42-tw-16,41),label,font=F(19,True),fill=INK)
    d.text((44,103),s["section"],font=F(35,True),fill=INK)
    d.line((44,155,W-44,155),fill=NAVY,width=2)
    return im,d

def caption(d,speaker,text):
    labels={"clearline":"ClearLine","caller":"Caller","keypad":"Keypad","interrupt":"Interruption","":"ClearLine"}
    d.rounded_rectangle((44,548,W-44,680),radius=18,fill="#101a30")
    content=f"{text}"
    size=29
    while size>18:
        ls=wrap(d,content,F(size,True),W-140)
        if len(ls)<=3: break
        size-=1
    full=len(ls)
    if full>4: raise ValueError("Caption overflow")
    lh=size+7
    y=548+(132-lh*len(ls))/2
    for line in ls:
        tw=d.textlength(line,font=F(size,True))
        d.text(((W-tw)/2,y),line,font=F(size,True),fill="white");y+=lh
    return

def chunks(text,limit=115):
    if len(text)<=limit:return [text]
    words=text.split()
    count=math.ceil(len(text)/limit)
    while True:
        # Prefer sentence boundaries, keeping each caption balanced.
        target=len(text)/count
        out=[];cur=""
        remaining=len(text)
        for idx,w in enumerate(words):
            candidate=(cur+" "+w).strip()
            boundary=cur.endswith((".", "?", "!")) and len(cur)>=target*.55
            if cur and (len(candidate)>limit or boundary or (len(candidate)>target and len(cur)>=target*.8 and len(out)<count-1)):
                out.append(cur);cur=w
            else:cur=candidate
        if cur:out.append(cur)
        return out

def bubble(d,y,w,text,active=True,offset=0):
    caller=w in ("caller","keypad","interrupt")
    label={"clearline":"ClearLine","caller":"Caller","keypad":"Caller used keypad","interrupt":"Caller"}[w]
    fill="#dceeff" if not caller else "#fff1bf"
    outline=BLUE if not caller else "#755000"
    x1=330 if caller else 44
    x2=W-44 if caller else 950
    size=28 if active else 22
    while True:
        ls=wrap(d,text,F(size),x2-x1-44)
        if len(ls)<=4 or size<=18:break
        size-=2
    if not active: ls=ls[:2]
    hh=42+len(ls)*(size+7)+12
    x1+=offset;x2+=offset
    d.rounded_rectangle((x1,y,x2,y+hh),radius=18,fill=fill,outline=outline,width=2)
    d.text((x1+22,y+10),label,font=F(18,True),fill=NAVY if not caller else "#4d3500")
    yy=y+39
    for line in ls:
        d.text((x1+22,yy),line,font=F(size),fill=INK);yy+=size+7
    return hh

def render(s,prev,p,cap):
    im,d=base(s,p)
    off=int((1-min(1,p*8))**2*35)
    if s["kind"]=="talk":
        y=174
        if prev and prev["kind"]=="talk" and prev["section"]==s["section"]:
            if len(s["text"])<180:
                y+=bubble(d,y,prev["speaker"],prev["text"],active=False)+18
        hh=bubble(d,y,s["speaker"],s["text"],active=True,offset=off)
        if y+hh>538:
            im,d=base(s,p)
            bubble(d,174,s["speaker"],s["text"],active=True,offset=off)
    elif s["kind"]=="staff":
        d.rounded_rectangle((44,174,W-44,530),radius=18,fill="#f5f9ff",outline=NAVY,width=2)
        d.text((70,190),R["reference"],font=F(28,True),fill=NAVY)
        d.text((1000,194),"Submitted",font=F(24,True),fill=TEAL)
        left=[("Name",R["name"]),("Phone","719-555-0142"),("County",R["county"]),("Type of help",R["matter"].title())]
        right=[("Deadline",R["deadline"]),("Other party",R["otherParty"]),("Callback",R["accommodation"]),("Language","English")]
        for col,items in enumerate([left,right]):
            for j,(k,v) in enumerate(items):
                x=70+col*580;y=244+j*44
                d.text((x,y),k,font=F(20,True),fill=NAVY)
                d.text((x+155,y),v,font=F(19),fill=INK)
        for j,line in enumerate(wrap(d,"Situation: "+R["story"],F(21),1120)):
            d.text((70,438+j*30),line,font=F(21),fill=INK)
    elif s["kind"]=="architecture":
        boxes=[("Caller","Any telephone"),("Twilio","ConversationRelay"),("ClearLine","Intake conversation"),("Staff queue","Confirmed intake")]
        for j,(a,b) in enumerate(boxes):
            x=44+j*306
            y=230+off//2
            d.rounded_rectangle((x,y,x+270,y+170),radius=20,fill=["#dceeff","#ffe7a8","#dceeff","#d5f5e8"][j],outline=NAVY,width=2)
            for text,size,bold,yy in [(a,32,True,y+43),(b,20,False,y+100)]:
                while d.textlength(text,font=F(size,bold))>244:size-=1
                tw=d.textlength(text,font=F(size,bold))
                d.text((x+(270-tw)/2,yy),text,font=F(size,bold),fill=INK)
            if j<3:
                ax=x+275;ay=y+85
                d.line((ax,ay,ax+23,ay),fill=NAVY,width=4)
                d.polygon([(ax+27,ay),(ax+15,ay-8),(ax+15,ay+8)],fill=NAVY)
        msg="An optional language model can summarize the intake for staff."
        d.text((44,452),msg,font=F(27),fill=INK)
    caption(d,s["speaker"],cap)
    return im

def stamp(t):
    ms=round(t*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

timeline=[];caps=[]
t=0
for i,s in enumerate(scenes):
    cs=chunks(s["text"])
    weight=sum(max(1,len(c)) for c in cs);ct=t
    s["captions"]=[]
    for c in cs:
        cd=s["dur"]*max(1,len(c))/weight
        s["captions"].append((ct-t,ct-t+cd,c))
        who={"clearline":"ClearLine","caller":"Caller","keypad":"Keypad","interrupt":"Caller"}.get(s["speaker"],"Narration")
        caps.append(dict(part=s["part"],start=ct,end=ct+cd,text=f"{who}: {c}"))
        ct+=cd
    timeline.append(dict(part=s["part"],start=t,end=t+s["dur"],section=s["section"],speaker=s["speaker"],text=s["text"]))
    t+=s["dur"]

def write_srt(path,items,offset=0):
    Path(path).write_text("\n".join(f"{i+1}\n{stamp(c['start']-offset)} --> {stamp(c['end']-offset)}\n{c['text']}\n" for i,c in enumerate(items)),encoding="utf8")

parts={}
for part in ["call","outro"]:
    ids=[i for i,s in enumerate(scenes) if s["part"]==part]
    start=timeline[ids[0]]["start"]
    wav=WORK/f"{part}.wav"
    with wave.open(str(wav),"wb") as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR)
        for i in ids:w.writeframes(pcm[i])
    out=HERE/f"{part}.mp4"
    cmd=["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
         "-i",str(wav),"-c:v","libx264","-preset","ultrafast","-threads","4","-crf","21","-pix_fmt","yuv420p",
         "-c:a","aac","-b:a","128k","-ar","48000","-ac","2","-shortest","-movflags","+faststart",str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in ids:
        s=scenes[i];prev=scenes[i-1] if i else None;cache={}
        for f in range(s["frames"]):
            local=f/FPS
            cap=next((c for a,b,c in s["captions"] if a<=local<b),s["captions"][-1][2])
            # Animate the entrance, then hold for comfortable reading.
            anim=min(f,FPS//4)
            key=(anim,cap)
            if key not in cache:
                cache[key]=render(s,prev,anim/s["frames"],cap).tobytes()
            proc.stdin.write(cache[key])
        if i in (0,14,24,len(scenes)-1):
            render(s,prev,0.5,s["captions"][0][2]).save(WORK/f"preview-{i:03d}.png")
    proc.stdin.close()
    if proc.wait()!=0:raise SystemExit("ffmpeg failed")
    pc=[c for c in caps if c["part"]==part]
    write_srt(HERE/f"{part}.srt",pc,start)
    parts[part]=dict(file=out.name,duration=sum(scenes[i]["dur"] for i in ids))

(HERE/"timeline.json").write_text(json.dumps(dict(kind="simulated",duration=total,parts=parts,scenes=timeline),indent=2,ensure_ascii=False))
write_srt(Path(args.output).with_suffix(".srt"),caps)
subprocess.run(["python3",str(HERE/"assemble.py"),"--output",args.output],check=True)
