interface BreadcrumbsProps {
  path: string;
  onNavigate: (path: string) => void;
  onHome: () => void;
}

export function Breadcrumbs({ path, onNavigate, onHome }: BreadcrumbsProps) {
  const segments = path === "/" ? [] : path.split("/").filter(Boolean);

  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <button type="button" className="breadcrumb-link" onClick={onHome}>
        Partitions
      </button>
      <span className="breadcrumb-separator">/</span>
      <button type="button" className="breadcrumb-link" onClick={() => onNavigate("/")}>
        /
      </button>
      {segments.map((segment, index) => {
        const segmentPath = `/${segments.slice(0, index + 1).join("/")}`;
        const isLast = index === segments.length - 1;

        return (
          <span key={segmentPath} className="breadcrumb-segment">
            <span className="breadcrumb-separator">/</span>
            {isLast ? (
              <span className="breadcrumb-current">{segment}</span>
            ) : (
              <button
                type="button"
                className="breadcrumb-link"
                onClick={() => onNavigate(segmentPath)}
              >
                {segment}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}
