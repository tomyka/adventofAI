const AVC = ["#2c6fb7", "#c8233c", "#2f8f4e", "#7b4bc4", "#f07a3a", "#0f8b8d"];
export function Avatar({ name, i }: { name: string; i: number }) {
  return (
    <span className="av" style={{ background: AVC[i % AVC.length] }} aria-hidden="true">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
