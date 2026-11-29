import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionHref,
  onAction,
  actionType = 'link'
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center text-center rounded-2xl p-10 border border-dashed border-sphere-border"
    >
      {icon && (
        <div className="mb-4 text-sphere-faded">
          {icon}
        </div>
      )}
      <h3 className="text-base font-medium text-sphere-text">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-sphere-subtext max-w-md">{description}</p>
      )}
      {actionLabel && (actionHref || onAction) && (
        actionType === 'link' ? (
          <Link to={actionHref || '#'} className="mt-5 btn-primary">
            {actionLabel}
          </Link>
        ) : (
          <button type="button" onClick={onAction} className="mt-5 btn-primary">
            {actionLabel}
          </button>
        )
      )}
    </motion.div>
  );
}
