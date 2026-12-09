import { useEffect, useRef, useState } from "react";
import type { LessonId } from "./content/unit1";
import { Balloons } from "./screens/Balloons/Balloons";
import { GardenMap } from "./screens/GardenMap/GardenMap";
import { LessonComplete } from "./screens/LessonComplete/LessonComplete";
import { ListenChoose } from "./screens/ListenChoose/ListenChoose";
import { StickerBook } from "./screens/StickerBook/StickerBook";
import { Elsewhere, TimeUp } from "./screens/TimeUp/TimeUp";
import { Welcome } from "./screens/Welcome/Welcome";
import { AddChild } from "./screens/parents/AddChild";
import { Dashboard } from "./screens/parents/Dashboard";
import { ParentGate } from "./screens/parents/ParentGate";
import { WhoPlays } from "./screens/parents/WhoPlays";
import {
  type Family,
  addChild,
  addUsage,
  childData,
  clearFamily,
  finishLesson,
  loadFamily,
  recordWord,
  remainingSeconds,
  saveFamily,
  updateChild,
} from "./state/family";
import { acquireLesson } from "./state/lessonLock";
import { isLocalMode, markMigrate, setLocalMode, supabase, takeMigrate } from "./server/client";
import { eventsFromData, makeEvent, newId } from "./server/events";
import { GoneError, clearOutbox, deleteAccount, endLesson, pull, push, queue, sendMagicLink, startLesson } from "./server/sync";
import { Login } from "./screens/parents/Login";

/** الدرس خطوتين: «المس واكتشف» (البالونات) وبعدها «اسمع واختار» */
type Step = "explore" | "quiz";

type ParentScreen = { name: "dashboard"; childId: string } | { name: "addChild" };

type Screen =
  | { name: "setup" }
  | { name: "who" }
  | { name: "gate"; then: ParentScreen }
  | ParentScreen
  | { name: "welcome" }
  | { name: "map" }
  | { name: "stickers" }
  | { name: "lesson"; id: LessonId; run: number; step: Step }
  | { name: "complete"; id: LessonId }
  | { name: "timeUp" }
  | { name: "elsewhere"; id: LessonId };

/** شاشات الطفل */
const KID_SCREENS = new Set<Screen["name"]>(["welcome", "map", "stickers", "lesson", "complete"]);

/** local: على الجهاز بس. in: الأهل داخلين بحساب Supabase */
type Auth = "checking" | "login" | "local" | "in";
/** كل كم ثانية منسجّل وقت اللعب */
const TICK = 5;

export default function App() {
  const [family, setFamily] = useState<Family>(loadFamily);
  const [childId, setChildId] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>(() => (loadFamily().children.length === 0 ? { name: "setup" } : { name: "who" }));
  const steal = useRef(false);
  const [auth, setAuth] = useState<Auth>(() => (isLocalMode() ? "local" : "checking"));
  /** حجز الدرس الجاري: من الخادم إذا في اتصال، وإلا معرّف محلي */
  const hold = useRef<string | null>(null);

  const child = family.children.find((c) => c.id === childId) ?? null;
  const data = child ? childData(family, child.id) : null;

  useEffect(() => saveFamily(family), [family]);

  const online = auth === "in";
  /** كل تغيير على التقدّم بيصير حدث، وبينرفع لما يكون في حساب */
  const emit = (...args: Parameters<typeof makeEvent>) => {
    if (online) queue(makeEvent(...args));
  };

  // الدخول: جلسة Supabase موجودة؟ والرابط السحري بيرجع لهون
  useEffect(() => {
    if (!supabase || auth === "local") return;
    void supabase.auth.getSession().then(({ data }) => setAuth((a) => (a === "local" ? a : data.session ? "in" : "login")));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) setAuth("in");
      if (event === "SIGNED_OUT") setAuth((a) => (a === "local" ? a : "login"));
    });
    return () => data.subscription.unsubscribe();
  }, [auth]);

  // المزامنة: أول ما يدخل، وكل ٣٠ ثانية، ولما يرجع الاتصال
  const familyRef = useRef(family);
  useEffect(() => {
    familyRef.current = family;
  });
  useEffect(() => {
    if (!online) return;
    let stop = false;
    async function sync(first: boolean) {
      try {
        if (first && takeMigrate()) {
          for (const c of familyRef.current.children) eventsFromData(c.id, childData(familyRef.current, c.id)).forEach(queue);
        }
        await push(familyRef.current.children);
        const server = await pull();
        if (stop) return;
        setFamily(server);
        if (first) setScreen(server.children.length === 0 ? { name: "setup" } : { name: "who" });
      } catch (e) {
        if (e instanceof GoneError) {
          // الحساب انحذف من جهاز تاني: منمسح كل شي هون (القسم 7)
          clearFamily();
          clearOutbox();
          setFamily({ children: [], data: {} });
          setChildId(null);
          await supabase?.auth.signOut({ scope: "local" });
        }
        // غير هيك: ما في اتصال، منكمّل على الجهاز ومنجرّب بعدين
      }
    }
    void sync(true);
    const t = setInterval(() => void sync(false), 30_000);
    const onOnline = () => void sync(false);
    window.addEventListener("online", onOnline);
    return () => {
      stop = true;
      clearInterval(t);
      window.removeEventListener("online", onOnline);
    };
  }, [online]);

  // ساعة اللعب: بتعدّ بس والدرس مفتوح والصفحة ظاهرة (3.2)
  const counting = !!child && screen.name === "lesson";
  useEffect(() => {
    if (!counting || !child) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      setFamily((f) => addUsage(f, child.id, TICK));
      if (online) queue(makeEvent(child.id, "usage", null, TICK, hold.current));
    }, TICK * 1000);
    return () => clearInterval(t);
  }, [counting, child, online]);

  const outOfTime = !!child && remainingSeconds(family, child) <= 0;

  // قفل الدرس (K13): لما الطفل يفوت على درس، ولما يطلع منه بنفلته
  const lessonId = screen.name === "lesson" ? screen.id : null;
  useEffect(() => {
    if (!lessonId || !child) return;
    let release: (() => void) | null = null;
    let gone = false;
    let serverHold: string | null = null;
    const stealing = steal.current;
    steal.current = false;
    hold.current = newId();
    void acquireLesson(child.id, stealing, () => setScreen({ name: "elsewhere", id: lessonId })).then(async (r) => {
      if (gone) return r?.();
      if (!r) return setScreen({ name: "elsewhere", id: lessonId });
      release = r;
      if (!online) return;
      // متصل: الخادم بيحجز الرصيد، فما بيبدأ درسين للطفل نفسه من جهازين
      const h = await startLesson(child.id, lessonId, stealing);
      if (h === "busy") setScreen({ name: "elsewhere", id: lessonId });
      else if (h === "time_up") setScreen({ name: "timeUp" });
      else if (h) {
        hold.current = h.holdId;
        serverHold = h.holdId;
        if (gone) void endLesson(child.id, h.holdId);
      }
    });
    return () => {
      gone = true;
      release?.();
      if (serverHold) void endLesson(child.id, serverHold);
    };
  }, [lessonId, child, online]);

  /** شاشة طفل جديدة، إلا إذا خلص وقت اليوم */
  function kidGo(next: Screen) {
    setScreen(outOfTime ? { name: "timeUp" } : next);
  }
  const openLesson = (id: LessonId) => kidGo({ name: "lesson", id, run: Date.now(), step: "explore" });

  // شاشة طفل بدون طفل مختار: منرجع لـ«مين بيلعب؟».
  // خلص الوقت وهو مش بنص نشاط: بيطلع الوداع (K12). جوّا الدرس منستنى لآخر الخطوة.
  const view: Screen =
    !child && KID_SCREENS.has(screen.name)
      ? { name: "who" }
      : outOfTime && (screen.name === "map" || screen.name === "stickers" || screen.name === "welcome")
        ? { name: "timeUp" }
        : screen;

  if (auth === "checking") return null;
  if (auth === "login")
    return (
      <Login
        send={sendMagicLink}
        onLocal={() => {
          setLocalMode(true);
          setAuth("local");
        }}
      />
    );

  switch (view.name) {
    case "setup":
      return (
        <AddChild
          first
          onSave={(input) => {
            setFamily(addChild(family, input).family);
            setScreen({ name: "who" });
          }}
        />
      );

    case "who":
      return (
        <WhoPlays
          kids={family.children}
          onPick={(c) => {
            setChildId(c.id);
            setScreen(remainingSeconds(family, c) <= 0 ? { name: "timeUp" } : { name: "welcome" });
          }}
          onParents={() => setScreen({ name: "gate", then: { name: "dashboard", childId: childId ?? family.children[0].id } })}
          onAdd={() => setScreen({ name: "gate", then: { name: "addChild" } })}
        />
      );

    case "gate":
      return <ParentGate onPass={() => setScreen(view.then)} onCancel={() => setScreen(child ? { name: "map" } : { name: "who" })} />;

    case "addChild":
      return (
        <AddChild
          onCancel={() => setScreen({ name: "who" })}
          onSave={(input) => {
            const r = addChild(family, input);
            setFamily(r.family);
            setScreen({ name: "dashboard", childId: r.child.id });
          }}
        />
      );

    case "dashboard":
      return (
        <Dashboard
          family={family}
          childId={view.childId}
          onSelect={(id) => setScreen({ name: "dashboard", childId: id })}
          onSessionMinutes={(id, m) => setFamily(updateChild(family, id, { sessionMinutes: m }))}
          onCompanion={(id, c) => setFamily(updateChild(family, id, { companion: c }))}
          onAddChild={() => setScreen({ name: "addChild" })}
          onDeleteAll={async () => {
            if (online) {
              try {
                await deleteAccount();
              } catch {
                return false;
              }
            }
            clearFamily();
            clearOutbox();
            setFamily({ children: [], data: {} });
            setChildId(null);
            setScreen({ name: "setup" });
            return true;
          }}
          onSignOut={
            online
              ? async () => {
                  await push(family.children).catch(() => {});
                  await supabase?.auth.signOut({ scope: "local" });
                  clearFamily();
                  clearOutbox();
                  setFamily({ children: [], data: {} });
                  setChildId(null);
                }
              : supabase
                ? () => {
                    // من «بدون حساب» لحساب: البيانات المحلية بتنرفع بعد الدخول
                    markMigrate();
                    setLocalMode(false);
                    setAuth("login");
                  }
                : undefined
          }
          signedIn={online}
          onBack={() => {
            setChildId(null);
            setScreen({ name: "who" });
          }}
        />
      );
  }

  // من هون وتحت شاشات الطفل (view فوق بيضمن إنه في طفل مختار)
  if (!child || !data) return null;
  const companion = child.companion;

  switch (view.name) {
    case "welcome":
      return <Welcome companion={companion} onStart={() => kidGo({ name: "map" })} />;
    case "map":
      return (
        <GardenMap
          companion={companion}
          progress={data}
          onOpenLesson={openLesson}
          onOpenStickers={() => setScreen({ name: "stickers" })}
          onParents={() => setScreen({ name: "gate", then: { name: "dashboard", childId: child.id } })}
        />
      );
    case "stickers":
      return <StickerBook companion={companion} stickers={data.stickers} onBack={() => setScreen({ name: "map" })} />;
    case "lesson":
      if (view.step === "explore")
        return (
          <Balloons
            key={view.run}
            companion={companion}
            onExit={() => setScreen({ name: "map" })}
            onDone={() => kidGo({ ...view, step: "quiz" })}
          />
        );
      return (
        <ListenChoose
          key={view.run}
          companion={companion}
          onExit={() => setScreen({ name: "map" })}
          onWord={(w, first) => {
            setFamily((f) => recordWord(f, child.id, w, first));
            emit(child.id, "word", w, first ? 1 : 0);
          }}
          onComplete={() => {
            setFamily((f) => finishLesson(f, child.id, view.id));
            emit(child.id, "lesson_done", view.id);
            setScreen({ name: "complete", id: view.id });
          }}
        />
      );
    case "complete":
      return <LessonComplete companion={companion} onAgain={() => openLesson(view.id)} onMap={() => kidGo({ name: "map" })} />;
    case "timeUp":
      return (
        <TimeUp
          companion={companion}
          onBye={() => {
            setChildId(null);
            setScreen({ name: "who" });
          }}
        />
      );
    case "elsewhere":
      return (
        <Elsewhere
          companion={companion}
          onHere={() => {
            steal.current = true;
            openLesson(view.id);
          }}
          onBack={() => setScreen({ name: "map" })}
        />
      );
  }
}
