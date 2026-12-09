import { Character } from "../../components/Character/Character";
import { Icon } from "../../components/Icon/Icon";
import { type Child, MAX_CHILDREN } from "../../state/family";
import styles from "./WhoPlays.module.css";

type Props = {
  kids: Child[];
  onPick: (child: Child) => void;
  onParents: () => void;
  onAdd: () => void;
};

/** مين بيلعب؟ (P7): الطفل بيلاقي حاله من صورة رفيقه */
export function WhoPlays({ kids, onPick, onParents, onAdd }: Props) {
  return (
    <main className={styles.screen}>
      <button type="button" className={styles.parents} onClick={onParents} aria-label="للأهل">
        <Icon name="parents" size={32} />
      </button>
      <h1 className={styles.title}>مين بيلعب؟</h1>
      <ul className={styles.list}>
        {kids.map((c) => (
          <li key={c.id}>
            <button type="button" className={styles.kid} onClick={() => onPick(c)}>
              <span className={styles.avatar} data-companion={c.companion} aria-hidden="true">
                <Character name={c.companion} mood="happy" />
              </span>
              <span className={styles.name}>{c.nickname}</span>
            </button>
          </li>
        ))}
        {kids.length < MAX_CHILDREN && (
          <li>
            <button type="button" className={styles.add} onClick={onAdd}>
              <span className={styles.plus} aria-hidden="true">
                +
              </span>
              <span>طفل جديد</span>
              <span className={styles.small}>للأهل</span>
            </button>
          </li>
        )}
      </ul>
    </main>
  );
}
