import React from 'react';

/**
 * SpotlightCard: Clean specular container card with polymorphic element support
 * and flex layout propagation across dashboard, analytics, and revision modules.
 */
export default function SpotlightCard({
  children,
  className = '',
  contentClassName = '',
  as: Component = 'div',
  spotlightColor: _spotlightColor,
  borderColor: _borderColor,
  radius: _radius,
  ...props
}) {
  return (
    <Component
      className={`spotlight-card specular-card group relative overflow-hidden transition-[border-color,box-shadow] duration-200 hover:border-line/90 dark:hover:border-white/15 ${className}`}
      {...props}
    >
      {/* Card Content (forwards flex column layout to preserve justify-between and flex-1) */}
      <div className={`relative z-10 w-full h-full flex-1 flex flex-col justify-between min-w-0 ${contentClassName}`}>
        {children}
      </div>
    </Component>
  );
}
