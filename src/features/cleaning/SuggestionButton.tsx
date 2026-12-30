import styles from './Line.module.css';

interface Props {
  text: string;
  value: string;
  onApply: () => void;
}

export function SuggestionButton({ text, value, onApply }: Props) {
  return (
    <button type="button" className={styles.suggestion} onClick={onApply}>
      {text}: <strong>{value}</strong>
    </button>
  );
}
