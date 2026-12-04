import { DentalCareIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import styles from "./HeroBanner.module.css";

export default function HeroBanner({ title, description, action }) {
  return (
    <section className={styles.banner}>
      <div className={styles.copy}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        <a className={styles.action} href={action.href}>
          {action.label}
        </a>
      </div>
      <div className={styles.visual} aria-hidden="true">
        <HugeiconsIcon icon={DentalCareIcon} className={styles.icon} />
      </div>
    </section>
  );
}
