"""
أصوات زيد ونور من أصوات مايكروسوفت الطبيعية (edge-tts، مجانية، بدون حساب).
بيشتغل على أي كمبيوتر فيه Python وإنترنت. ما بيحتاج ffmpeg.

    pip install edge-tts
    python make-voices-edge.py --sample               # عيّنات: كل شخصية بـ ٣ درجات (A أوطى، C أعلى)، بمجلد sample
    python make-voices-edge.py --zaid B --nor A --en maisie   # كل الجمل بالاختيارات، بمجلد out

الجمل جوا الملف (LINES تحت)، منسوخة من src/content/unit1.ts عن طريق scripts/export-lines.ts.
ملاحظة: edge-tts مش أداة رسمية من مايكروسوفت؛ مناسبة لمشروع بورتفوليو، مش لإطلاق تجاري.
"""
import asyncio
import sys
from pathlib import Path

import edge_tts

# مايكروسوفت ما عندها صوت طفل بالعربي، فمنعلّي طبقة الصوت العربي ليصير أصغر وألطف.
# الإنجليزي دايمًا بصوت Ana (طفلة حقيقية)، ببطء، وبدون تغيير طبقة، عشان اللفظ يضل صحيح.
# صوتين أطفال للإنجليزي: Ana (أمريكية) و Maisie (بريطانية، لفظها أوضح غالبًا). --en maisie أو --en ana
EN_VOICES = {
    "ANA": {"voice": "en-US-AnaNeural", "pitch": "+0Hz", "rate": "-20%", "volume": "-5%"},
    "MAISIE": {"voice": "en-GB-MaisieNeural", "pitch": "+0Hz", "rate": "-20%", "volume": "-5%"},
}
EN = EN_VOICES["MAISIE"]

# ٣ درجات لكل شخصية: --sample بيعمل الثلاثة لتختاري، وبعدين --zaid B --nor A
LEVELS = {
    "zaid": {"voice": "ar-JO-TaimNeural", "A": "+35Hz", "B": "+60Hz", "C": "+85Hz"},
    "nor": {"voice": "ar-JO-SanaNeural", "A": "+30Hz", "B": "+50Hz", "C": "+70Hz"},
}
SAMPLE = {"welcome", "word-yellow", "word-red", "correct-yellow", "hint"}


def arabic(who: str, level: str) -> dict:
    return {"voice": LEVELS[who]["voice"], "pitch": LEVELS[who][level], "rate": "-5%", "volume": "-5%"}


async def segment(seg, cfg) -> bytes:
    text = seg["text"]
    if seg["lang"] == "en" and not text.endswith((".", "!", "?")):
        text += "."  # الكلمة لحالها بتنلفظ أوضح مع نقطة
    c = edge_tts.Communicate(text, cfg["voice"], pitch=cfg["pitch"], rate=cfg["rate"], volume=cfg["volume"])
    out = b""
    async for chunk in c.stream():
        if chunk["type"] == "audio":
            out += chunk["data"]
    return out


async def make(who: str, line: dict, level: str) -> bytes:
    parts = []
    for seg in line["segments"]:
        parts.append(await segment(seg, EN if seg["lang"] == "en" else arabic(who, level)))
    # كل الأصوات بنفس صيغة mp3، فالأجزاء بتنلزق ورا بعض مباشرة
    return b"".join(parts)


def arg(name: str, default: str) -> str:
    return sys.argv[sys.argv.index(name) + 1].upper() if name in sys.argv else default


async def main():
    here = Path(__file__).resolve().parent
    if "--sample" in sys.argv:
        out = here / "sample"
        out.mkdir(exist_ok=True)
        for who, items in LINES.items():
            for line in items:
                if line["id"] not in SAMPLE:
                    continue
                if line["id"].startswith("word-"):
                    # الإنجليزي نفسه للشخصيتين: بنجرّب الصوتين مرة وحدة
                    if who != "zaid":
                        continue
                    for en_name, cfg in EN_VOICES.items():
                        name = f"english-{en_name.lower()}-{line['id']}.mp3"
                        try:
                            (out / name).write_bytes(await segment(line["segments"][0], cfg))
                            print(name, flush=True)
                        except Exception as e:  # إذا صوت مش متوفر، منكمّل بالباقي
                            print(f"ما زبط {name}: {e}", flush=True)
                    continue
                for level in ("A", "B", "C"):
                    name = f"{who}-{level}-{line['id']}.mp3"
                    (out / name).write_bytes(await make(who, line, level))
                    print(name, flush=True)
        return

    global EN
    EN = EN_VOICES[arg("--en", "MAISIE")]
    levels = {"zaid": arg("--zaid", "B"), "nor": arg("--nor", "B")}
    out = here / "out"
    # كل جزء بملف لحاله (id__0.mp3، id__1.mp3...). التجميع بيصير بـ scripts/join-voices.py،
    # اللي بيحط وقفة قصيرة قبل الكلمة الإنجليزية عشان تنسمع واضحة.
    for who, items in LINES.items():
        (out / who).mkdir(parents=True, exist_ok=True)
        for line in items:
            for i, seg in enumerate(line["segments"]):
                cfg = EN if seg["lang"] == "en" else arabic(who, levels[who])
                (out / who / f"{line['id']}__{i}.mp3").write_bytes(await segment(seg, cfg))
            print(f"{who}/{line['id']}", flush=True)


LINES = {
 "zaid": [
  {
   "id": "welcome",
   "segments": [
    {
     "lang": "ar",
     "text": "أهلًا! أنا زيد. تعال نتعلّم الإنجليزي سوا!"
    }
   ]
  },
  {
   "id": "map-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد بستاننا! يلا على درس الألوان."
    }
   ]
  },
  {
   "id": "map-locked",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد الدرس لسا مسكّر. خلّص اللي قبله أول."
    }
   ]
  },
  {
   "id": "map-soon",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد الدرس بيجهز قريب!"
    }
   ]
  },
  {
   "id": "colors-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "اليوم رح نتعلّم الألوان! المس البالونات واسمع ألوانها."
    }
   ]
  },
  {
   "id": "balloons-done",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! سمعت كل الألوان. يلا نلعب!"
    }
   ]
  },
  {
   "id": "choose-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "اسمع الكلمة واختار اللون."
    }
   ]
  },
  {
   "id": "word-red",
   "segments": [
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "word-green",
   "segments": [
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "word-yellow",
   "segments": [
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "word-blue",
   "segments": [
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "word-orange",
   "segments": [
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "correct-red",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "correct-green",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "correct-yellow",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "correct-blue",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "correct-orange",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "hint",
   "segments": [
    {
     "lang": "ar",
     "text": "قرّبت! اسمع كمان مرة."
    }
   ]
  },
  {
   "id": "reveal-red",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "reveal-green",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "reveal-yellow",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "reveal-blue",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "reveal-orange",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "colors-done",
   "segments": [
    {
     "lang": "ar",
     "text": "خلّصت درس الألوان! ربحت ملصق زيتونة."
    }
   ]
  },
  {
   "id": "stickers-none",
   "segments": [
    {
     "lang": "ar",
     "text": "لسا ما عندك ملصقات. خلّص درس وخذ أول ملصق!"
    }
   ]
  },
  {
   "id": "stickers-some",
   "segments": [
    {
     "lang": "ar",
     "text": "شوف ملصقاتك! كل درس بتخلّصه بيعطيك ملصق جديد."
    }
   ]
  }
 ],
 "nor": [
  {
   "id": "welcome",
   "segments": [
    {
     "lang": "ar",
     "text": "أهلًا! أنا نور. تعال نتعلّم الإنجليزي سوا!"
    }
   ]
  },
  {
   "id": "map-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد بستاننا! يلا على درس الألوان."
    }
   ]
  },
  {
   "id": "map-locked",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد الدرس لسا مسكّر. خلّص اللي قبله أول."
    }
   ]
  },
  {
   "id": "map-soon",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد الدرس بيجهز قريب!"
    }
   ]
  },
  {
   "id": "colors-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "اليوم رح نتعلّم الألوان! المس البالونات واسمع ألوانها."
    }
   ]
  },
  {
   "id": "balloons-done",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! سمعت كل الألوان. يلا نلعب!"
    }
   ]
  },
  {
   "id": "choose-intro",
   "segments": [
    {
     "lang": "ar",
     "text": "اسمع الكلمة واختار اللون."
    }
   ]
  },
  {
   "id": "word-red",
   "segments": [
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "word-green",
   "segments": [
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "word-yellow",
   "segments": [
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "word-blue",
   "segments": [
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "word-orange",
   "segments": [
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "correct-red",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "correct-green",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "correct-yellow",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "correct-blue",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "correct-orange",
   "segments": [
    {
     "lang": "ar",
     "text": "برافو! هاد"
    },
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "hint",
   "segments": [
    {
     "lang": "ar",
     "text": "قرّبت! اسمع كمان مرة."
    }
   ]
  },
  {
   "id": "reveal-red",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Red"
    }
   ]
  },
  {
   "id": "reveal-green",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Green"
    }
   ]
  },
  {
   "id": "reveal-yellow",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Yellow"
    }
   ]
  },
  {
   "id": "reveal-blue",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Blue"
    }
   ]
  },
  {
   "id": "reveal-orange",
   "segments": [
    {
     "lang": "ar",
     "text": "هاد هو"
    },
    {
     "lang": "en",
     "text": "Orange"
    }
   ]
  },
  {
   "id": "colors-done",
   "segments": [
    {
     "lang": "ar",
     "text": "خلّصت درس الألوان! ربحت ملصق زيتونة."
    }
   ]
  },
  {
   "id": "stickers-none",
   "segments": [
    {
     "lang": "ar",
     "text": "لسا ما عندك ملصقات. خلّص درس وخذ أول ملصق!"
    }
   ]
  },
  {
   "id": "stickers-some",
   "segments": [
    {
     "lang": "ar",
     "text": "شوف ملصقاتك! كل درس بتخلّصه بيعطيك ملصق جديد."
    }
   ]
  }
 ]
}

if __name__ == "__main__":
    asyncio.run(main())
