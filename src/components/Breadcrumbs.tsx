import { Link, useLocation } from 'react-router-dom';
import { breadcrumbs } from '../seo/metadata';
export function Breadcrumbs() {
  const items = breadcrumbs(useLocation().pathname);
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {items.map((item, index) => (
          <li key={item.path}>
            {index < items.length - 1 ? (
              <Link to={item.path}>{item.label}</Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
