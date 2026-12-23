import React from 'react';
import { FiSearch, FiX } from 'react-icons/fi';

function SearchFilterBar({
  searchValue,
  onSearchChange,
  placeholder = 'Search...',
  children,
}) {
  return (
    <div className="la-card p-3 mb-3">
      <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 gap-md-3">
        <div className="position-relative flex-grow-1">
          <FiSearch
            size={17}
            className="position-absolute la-text-muted"
            style={{ top: '50%', left: '0.85rem', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="form-control"
            style={{ paddingLeft: '2.45rem', paddingRight: searchValue ? '2.2rem' : '0.85rem' }}
            placeholder={placeholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={placeholder}
          />
          {searchValue && (
            <button
              type="button"
              className="btn btn-sm position-absolute p-1 border-0 bg-transparent la-text-muted"
              style={{ top: '50%', right: '0.45rem', transform: 'translateY(-50%)' }}
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <FiX size={16} />
            </button>
          )}
        </div>
        {children && <div className="d-flex flex-wrap align-items-center gap-2">{children}</div>}
      </div>
    </div>
  );
}

export default SearchFilterBar;
