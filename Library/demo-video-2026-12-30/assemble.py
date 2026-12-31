#!/usr/bin/env python3
"""Assemble the draft, or replace the simulated call with a consented real call."""
import argparse, json, re, subprocess, tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument("--real-call",type=Path,help="Recording of a consented real call (MP4, MOV, or audio).")
ap.add_argument("--captions",type=Path,help="SRT captions for the real call, timed from the start of that recording.")
ap.add_argument("--output",type=Path,default=None)
a=ap.parse_args()
if a.real_call and not a.captions: ap.error("--real-call requires --captions")
out=(a.output or (HERE.parent/("twilio-clearline-demo-real.mp4" if a.real_call else "twilio-clearline-demo-draft.mp4"))).resolve()

def run(cmd): subprocess.run([str(x) for x in cmd],check=True)
def duration(p):
 return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(p)],text=True))
def parse_time(s):
 h,m,rest=s.strip().replace(",",".").split(":");return int(h)*3600+int(m)*60+float(rest)
def fmt(t):
 ms=round(t*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
 return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
def read(p):
 items=[]
 for block in re.split(r"\n\s*\n",p.read_text(encoding="utf-8-sig").strip()):
  lines=block.splitlines()
  idx=next((i for i,l in enumerate(lines) if "-->" in l),None)
  if idx is None: continue
  st,en=lines[idx].split("-->")
  items.append((parse_time(st),parse_time(en),"\n".join(lines[idx+1:])))
 return items

if a.real_call and out.exists():
 ap.error(f"{out} already exists; choose a new --output to preserve it.")

with tempfile.TemporaryDirectory() as td:
 td=Path(td)
 call=HERE/"call.mp4"; callcaps=HERE/"call.srt"
 if a.real_call:
  src=a.real_call.resolve();cap=a.captions.resolve()
  if duration(src)+duration(HERE/"outro.mp4")>=180:
   ap.error("The real call plus the closing segment must be under 3 minutes. Trim the recording first.")
  streams=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(src)]))["streams"]
  hasv=any(s["codec_type"]=="video" for s in streams)
  if not any(s["codec_type"]=="audio" for s in streams):ap.error("The real-call recording has no audio.")
  # Copy captions to a simple filename so the subtitle filter needs no escaping.
  (td/"real.srt").write_text(cap.read_text(encoding="utf-8-sig"),encoding="utf8")
  call=td/"real.mp4";callcaps=cap
  cmd=["ffmpeg","-y","-loglevel","error"]
  if hasv:cmd += ["-i",src]
  else:cmd += ["-f","lavfi","-i","color=c=white:s=1280x720:r=12","-i",src]
  audio="0:a:0" if hasv else "1:a:0"
  vf="scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:white,fps=12,setsar=1,subtitles=real.srt:force_style='FontName=DejaVu Sans,FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=3,Outline=1,MarginV=22'"
  cmd += ["-map","0:v:0","-map",audio,"-vf",vf,"-c:v","libx264","-preset","veryfast","-crf","21","-pix_fmt","yuv420p",
          "-c:a","aac","-b:a","128k","-ar","48000","-ac","2","-t",str(duration(src)),call]
  subprocess.run([str(x) for x in cmd],check=True,cwd=td)

 items=read(callcaps)
 off=duration(call)
 items += [(s+off,e+off,t) for s,e,t in read(HERE/"outro.srt")]
 srt=out.with_suffix(".srt")
 srt.write_text("\n".join(f"{i+1}\n{fmt(s)} --> {fmt(e)}\n{t}\n" for i,(s,e,t) in enumerate(items)),encoding="utf8")
 run(["ffmpeg","-y","-loglevel","error","-i",call,"-i",HERE/"outro.mp4","-i",srt,
      "-filter_complex","[0:v]setpts=PTS-STARTPTS[v0];[0:a]aresample=48000,asetpts=PTS-STARTPTS[a0];[1:v]setpts=PTS-STARTPTS[v1];[1:a]aresample=48000,asetpts=PTS-STARTPTS[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]",
      "-map","[v]","-map","[a]","-map","2:s:0","-c:v","libx264","-preset","veryfast","-crf","22","-pix_fmt","yuv420p",
      "-c:a","aac","-b:a","128k","-c:s","mov_text","-metadata:s:s:0","language=eng","-movflags","+faststart",out])
print(out,round(duration(out),2),"seconds")
