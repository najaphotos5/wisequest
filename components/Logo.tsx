import Link from "next/link";
import { site } from "@/lib/site";
import { asset } from "@/lib/asset";

/** The WiseQuest logo: a tree of knowledge growing from an open book. */
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset("/img/logo.png")} width={512} height={512} alt="" aria-hidden="true" className={`shrink-0 rounded-full ${className}`} />
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-serif text-xl font-bold tracking-tight">{site.name}</span>
        <span className="hidden text-[10px] uppercase tracking-[0.12em] text-muted sm:block lg:hidden xl:block">{site.title}</span>
      </span>
    </Link>
  );
}
