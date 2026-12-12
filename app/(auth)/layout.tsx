import { Suspense } from "react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12 bg-[#f5f5f4]">
      <Suspense fallback={null}>{children}</Suspense>
    </div>
  );
}
