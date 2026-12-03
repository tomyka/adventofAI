import type { Settings } from "./types";

/* The model used on a day: a day override from the admin, otherwise the family default. */
export const modelFor = (s: Settings, day: number) => s.day_models[String(day)] || s.model;

/* Spending guard: a participant can send this many messages to the elf per day. */
export const DAILY_MESSAGES = 60;
export const MAX_MESSAGE = 4000;
