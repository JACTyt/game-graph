/**
 * A thin drag handle. `orientation` describes the axis the handle travels along:
 * "vertical" handles sit between left/right regions (drag horizontally);
 * "horizontal" handles sit between top/bottom regions (drag vertically).
 */
export function ResizeHandle({ orientation, handleProps, label, className = "" }) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      className={`resize-handle resize-handle--${orientation} ${className}`.trim()}
      {...handleProps}
    />
  );
}
