import type { KeyboardEvent } from "react";

export { cn } from "cn";

export function submitOnEnter(onSubmit: () => void) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSubmit();
    }
  };
}

const USER_COLORS = [
  "#111111",
  "#404040",
  "#525252",
  "#262626",
  "#737373",
  "#3f3f46",
];

export function colorForUser(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}
