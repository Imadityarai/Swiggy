from pathlib import Path
import subprocess,wave,shutil
work=Path('.tools')
with wave.open(str(work/'speech.wav'),'wb') as out:
 for i in range(10):
  with wave.open(str(work/f'voice{i}.wav')) as w:
   if not i:out.setparams(w.getparams())
   out.writeframes(w.readframes(w.getnframes()))
   out.writeframes(bytes(int(w.getframerate()*.5)*w.getsampwidth()*w.getnchannels()))
ffmpeg=shutil.which('ffmpeg') or next((work/'imageio_ffmpeg/binaries').glob('*.exe'))
subprocess.run([ffmpeg,'-loglevel','error','-y','-f','concat','-safe','0','-i',work/'capture.txt','-i',work/'speech.wav','-vf','fps=15,format=yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-c:a','aac','-movflags','+faststart','-shortest','submission/MessMate.mp4'],check=True)
