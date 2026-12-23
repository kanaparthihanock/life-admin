import React from 'react';
import { getInitials } from '../utils/dateUtils';

function Avatar({
  name = '',
  src = '',
  size = 42,
  color = 'var(--la-primary)',
  className = '',
  alt = '',
}) {
  const fontSize = Math.max(12, Math.round(size * 0.36));

  return (
    <div
      className={`la-avatar ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: `${fontSize}px`,
        backgroundColor: color,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={alt || name || 'Profile photo'}
          className="la-avatar-img"
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

export default Avatar;
