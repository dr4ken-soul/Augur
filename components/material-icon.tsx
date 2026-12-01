export function MaterialIcon({ name, label }: { name: string; label?: string }) {
  return (
    <>
      <span className="material-symbols-outlined" aria-hidden="true">{name}</span>
      {label ? <span className="sr-only">{label}</span> : null}
    </>
  );
}
