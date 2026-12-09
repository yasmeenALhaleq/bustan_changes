import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterName } from "../components/Character/Character";
import { type Line, say, stopSpeaking } from "./speech";

/** الشخصية بتحكي: talking بيضل true طول ما الصوت شغال (عشان التمّ يتحرك) */
export function useSpeaker(who: CharacterName) {
  const [talking, setTalking] = useState(false);
  const [caption, setCaption] = useState<Line | null>(null);
  const run = useRef(0);

  const speak = useCallback(
    async (line: Line) => {
      const id = ++run.current;
      setCaption(line);
      setTalking(true);
      await say(who, line);
      if (run.current === id) setTalking(false);
    },
    [who],
  );

  useEffect(() => () => stopSpeaking(), []);

  return { speak, talking, caption };
}
