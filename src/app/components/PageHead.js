import Reveal from "./Reveal";
import s from "./PageHead.module.css";

export default function PageHead({ label, title, children }) {
  return (
    <header className={`wrap ${s.head}`}>
      <span className="label">{label}</span>
      <h1 className={s.title}>{title}</h1>
      {children && <Reveal className={s.sub}>{children}</Reveal>}
    </header>
  );
}
