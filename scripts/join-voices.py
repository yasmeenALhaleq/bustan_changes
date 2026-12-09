"""
بيجمّع أجزاء الجمل اللي طلعت من make-voices-edge.py لملف واحد لكل جملة:
وقفة قصيرة قبل الكلمة الإنجليزية، وصوت متساوي بين كل الملفات.

    python3 scripts/join-voices.py <مجلد out> [--out public/audio]

بيحتاج ffmpeg. بيكتب public/audio/<zaid|nor>/<id>.mp3 وبيحدّث src/audio/voices.json.
"""
import argparse
import json
import re
import subprocess
import tempfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAUSE_S = 0.35


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", type=Path)
    ap.add_argument("--out", default=ROOT / "public" / "audio", type=lambda p: Path(p).resolve())
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        silence = tmp / "pause.wav"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                        "-t", str(PAUSE_S), str(silence)], check=True)
        for who_dir in sorted(p for p in args.src.iterdir() if p.is_dir()):
            parts = defaultdict(dict)
            for f in who_dir.glob("*__*.mp3"):
                m = re.fullmatch(r"(.+)__(\d+)\.mp3", f.name)
                parts[m.group(1)][int(m.group(2))] = f
            dest_dir = args.out / who_dir.name
            dest_dir.mkdir(parents=True, exist_ok=True)
            for line_id, segs in sorted(parts.items()):
                seq = []
                for i in sorted(segs):
                    wav = tmp / f"{who_dir.name}-{line_id}-{i}.wav"
                    # بنقص السكوت من الأول والآخر، عشان الوقفة تكون بإيدنا
                    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(segs[i]), "-af",
                                    "silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
                                    "silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                                    "-ar", "24000", "-ac", "1", str(wav)], check=True)
                    if seq:
                        seq.append(silence)
                    seq.append(wav)
                listing = tmp / "list.txt"
                listing.write_text("".join(f"file '{p}'\n" for p in seq))
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                                "-af", "adelay=120,apad=pad_dur=0.2,loudnorm=I=-18:TP=-2",
                                "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k",
                                str(dest_dir / f"{line_id}.mp3")], check=True)
                print(f"{who_dir.name}/{line_id}.mp3")

    if args.out == ROOT / "public" / "audio":
        index = {d.name: sorted(p.stem for p in d.glob("*.mp3")) for d in sorted(args.out.iterdir()) if d.is_dir()}
        (ROOT / "src" / "audio" / "voices.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
