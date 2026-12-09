"""
بيعمل ملفات صوت زيد ونور من النص، بأداة Piper (مجانية، مفتوحة المصدر، بتشتغل بدون إنترنت).

التشغيل:
    pip install piper-tts
    python3 scripts/make-voices.py --models <مجلد نماذج Piper> [--only welcome,word-red] [--out public/audio]

بيقرا الجمل من src/content/unit1.ts (عن طريق scripts/export-lines.ts)،
وبيكتب public/audio/<zaid|nor>/<id>.mp3، وبيحدّث src/audio/voices.json.
الجمل اللي فيها عربي وإنجليزي: كل جزء بصوته، وبعدين بينلزقوا.
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# الصوت لكل شخصية: النموذج، والطبقة (نصف تون)، وسرعة الحكي (أكبر = أبطأ)
VOICES = {
    "zaid": {
        "ar": {"model": "ar_JO-kareem-medium", "pitch": 4.0, "length": 1.08},
        "en": {"model": "en_US-kristin-medium", "pitch": 1.0, "length": 1.15},
    },
    "nor": {
        "ar": {"model": "ar_JO-kareem-medium", "pitch": 7.0, "length": 1.12},
        "en": {"model": "en_US-kristin-medium", "pitch": 3.0, "length": 1.2},
    },
}
GAP_MS = 150

# النطق: النص العربي بالتشكيل، باللهجة الأردنية.
# المشكّل الآلي بيحوّل الجمل لفصحى ("تُعالُ")، فبنكتب التشكيل بإيدنا.
# النص اللي بيظهر بالفقاعة بيضل من unit1.ts بدون تشكيل.
SAY = {
    "أهلًا! أنا زيد. تعال نتعلّم الإنجليزي سوا!": "أَهْلًا! أَنا زِيد. تَعال نِتْعَلَّم الإِنْجْلِيزِي سَوَا!",
    "أهلًا! أنا نور. تعال نتعلّم الإنجليزي سوا!": "أَهْلًا! أَنا نُور. تَعال نِتْعَلَّم الإِنْجْلِيزِي سَوَا!",
    "هاد بستاننا! يلا على درس الألوان.": "هاد بُسْتانْنا! يَلّا عَلى دَرْس الأَلْوان.",
    "هاد الدرس لسا مسكّر. خلّص اللي قبله أول.": "هاد الدَّرْس لِسّا مْسَكَّر. خَلِّص اِلْلي قَبْلُه أَوَّل.",
    "هاد الدرس بيجهز قريب!": "هاد الدَّرْس بِيِجْهَز قَرِيب!",
    "اليوم رح نتعلّم الألوان! المس البالونات واسمع ألوانها.": "اِلْيُوم رَح نِتْعَلَّم الأَلْوان! اِلْمِس البالُونات وِاسْمَع أَلْوانْها.",
    "برافو! سمعت كل الألوان. يلا نلعب!": "بْرافُو! سِمِعِت كُلّ الأَلْوان. يَلّا نِلْعَب!",
    "اسمع الكلمة واختار اللون.": "اِسْمَع الكِلْمَة وِاخْتار اللُّون.",
    "برافو! هاد": "بْرافُو! هاد",
    "قرّبت! اسمع كمان مرة.": "قَرَّبِت! اِسْمَع كَمان مَرَّة.",
    "هاد هو": "هاد هُوِّ",
    "خلّصت درس الألوان! ربحت ملصق زيتونة.": "خَلَّصِت دَرْس الأَلْوان! رِبِحِت مَلْصَق زَيْتُونَة.",
    "لسا ما عندك ملصقات. خلّص درس وخذ أول ملصق!": "لِسّا ما عِنْدَك مَلْصَقات. خَلِّص دَرْس وُخُذ أَوَّل مَلْصَق!",
    "شوف ملصقاتك! كل درس بتخلّصه بيعطيك ملصق جديد.": "شُوف مَلْصَقاتَك! كُلّ دَرْس بِتْخَلّصُه بِيَعْطِيك مَلْصَق جْدِيد.",
}


def export_lines():
    out = subprocess.run(
        ["node", "--experimental-strip-types", "--no-warnings", "scripts/export-lines.ts"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)


_loaded = {}


def espeak_friendly(t: str) -> str:
    """eSpeak بيقرا الشدّة صح بس إذا إجت قبل الحركة، والتاء المربوطة بآخر الكلمة بيلفظها t."""
    t = re.sub("([\u064B-\u0650\u0652])\u0651", "\u0651\\1", t)
    return re.sub("ة(?=[\\s.!،]|$)", "ه", t)


def load(models: Path, name: str):
    from piper_tts import PiperVoice

    if name not in _loaded:
        v = PiperVoice.load(str(models / f"{name}.onnx"))
        v.use_tashkeel = False  # التشكيل من SAY
        _loaded[name] = v
    return _loaded[name]


def synth(models: Path, voice: dict, text: str, dest: Path, lang: str):
    from piper_tts import SynthesisConfig

    if lang == "ar":
        if text not in SAY:
            sys.exit(f"ما في تشكيل لهاي الجملة بـ SAY: {text}")
        text = espeak_friendly(SAY[text])
    v = load(models, voice["model"])
    with wave.open(str(dest), "wb") as w:
        v.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=voice["length"]))
    # تغيير الطبقة بدون ما تتغير السرعة
    shifted = dest.with_suffix(".p.wav")
    ratio = 2 ** (voice["pitch"] / 12)
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-i", str(dest),
         "-af", f"rubberband=pitch={ratio:.4f}:formant=preserved,aresample=22050", "-ac", "1", str(shifted)],
        check=True,
    )
    return shifted


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", required=True, type=Path)
    ap.add_argument("--out", default=ROOT / "public" / "audio", type=lambda p: Path(p).resolve())
    ap.add_argument("--only", default="")
    args = ap.parse_args()
    only = set(filter(None, args.only.split(",")))

    lines = export_lines()
    made = {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for who, items in lines.items():
            (args.out / who).mkdir(parents=True, exist_ok=True)
            made[who] = []
            for line in items:
                if only and line["id"] not in only:
                    continue
                parts = []
                for i, seg in enumerate(line["segments"]):
                    parts.append(synth(args.models, VOICES[who][seg["lang"]], seg["text"], tmp / f"{who}-{line['id']}-{i}.wav", seg["lang"]))
                listing = tmp / "list.txt"
                gap = tmp / "gap.wav"
                with wave.open(str(gap), "wb") as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
                    w.writeframes(b"\0\0" * int(22050 * GAP_MS / 1000))
                seq = []
                for i, p in enumerate(parts):
                    if i:
                        seq.append(gap)
                    seq.append(p)
                listing.write_text("".join(f"file '{p}'\n" for p in seq))
                dest = args.out / who / f"{line['id']}.mp3"
                subprocess.run(
                    ["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(listing),
                     "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "22050", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", str(dest)],
                    check=True,
                )
                made[who].append(line["id"])
                print(f"{who}/{line['id']}.mp3")

    if args.out != ROOT / "public" / "audio":
        return  # تجربة بمجلد تاني: ما منلمس قائمة التطبيق
    # قائمة الملفات الموجودة، بيقراها src/audio/speech.ts
    index = {who: sorted(p.stem for p in (args.out / who).glob("*.mp3")) for who in lines}
    (ROOT / "src" / "audio" / "voices.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
