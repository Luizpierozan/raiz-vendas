import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";

export default function LayoutApp({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<div className="h-[61px] border-b border-black/10 bg-white" />}>
        <Cabecalho />
      </Suspense>
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
