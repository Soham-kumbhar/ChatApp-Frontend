export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  avatarUrl = null,
  online = false,
  selected = false,
  size = "md",
  ringColor = "ring-surface-container-low",
}) {
  const sizeClass = size === "sm" ? "w-8 h-8 text-[12px]" : size === "lg" ? "w-12 h-12 text-[14px]" : "w-10 h-10 text-[14px]";
  const dotSize = size === "sm" ? "w-2 h-2" : "w-2.5 h-2.5";
  const colorClass = selected
    ? "bg-primary-container text-on-primary-container"
    : "bg-surface-container-high text-on-surface";

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 font-title font-semibold ${sizeClass} ${colorClass}`}
      aria-label={`${name || "User"} avatar`}
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
      {online && (
        <span
          className={`absolute bottom-0 right-0 rounded-full bg-success ring-2 ${dotSize} ${ringColor}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
