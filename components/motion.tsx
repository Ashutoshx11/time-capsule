"use client";

import { MotionConfig } from "motion/react";

/** People who ask their system for less motion get fades instead of movement. */
export const Motion = ({ children }: { children: React.ReactNode }) => <MotionConfig reducedMotion="user">{children}</MotionConfig>;
