"""Create a timed walkthrough from capture_tour.cjs PNGs and text using FFmpeg."""
from pathlib import Path
import subprocess
import sys

folder = Path(sys.argv[1]).resolve()
output = Path(sys.argv[2]).resolve()
frames = sorted(folder.glob("[0-9][0-9].png"))
assert len(frames) == 14
filters = ["pad=1600:900:80:0:color=0x101831"]
for i, frame in enumerate(frames):
    filters.append(f"drawtext=font='Liberation Sans':textfile={frame.stem}.txt:"
                   f"fontsize=27:fontcolor=white:x=(w-text_w)/2:y=841:"
                   f"enable='between(t,{5*i},{5*i+4.99})'")
subprocess.run(["ffmpeg","-v","error","-y","-framerate","1/5","-i","%02d.png",
                "-vf", ",".join(filters)+",fps=24", "-c:v","libx264","-threads","3",
                "-crf","17","-pix_fmt","yuv420p","-movflags","+faststart",str(output)],
               cwd=folder,check=True)
