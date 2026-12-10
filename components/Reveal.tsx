"use client";

import { motion } from "framer-motion";

export function Reveal({
  show,
  instant = false,
  children,
  className = "",
}: {
  show: boolean;
  instant?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  if (!show) return null;
  if (instant) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
