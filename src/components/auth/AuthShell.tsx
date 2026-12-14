import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  BellRing,
  ClipboardList,
  QrCode,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { cn } from "@/lib/utils";

export type AuthHighlightIcon = "history" | "bell" | "qr" | "shield" | "wrench";

export interface AuthSidePanel {
  imageSrc: string;
  imageAlt: string;
  imagePosition?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights: Array<{
    icon: AuthHighlightIcon;
    title: string;
    description: string;
  }>;
}

interface AuthShellProps {
  backHref?: string;
  backLabel?: string;
  variant?: "split" | "centered";
  sidePanel?: AuthSidePanel;
  children: React.ReactNode;
}

const HIGHLIGHT_ICONS: Record<
  AuthHighlightIcon,
  React.ComponentType<{ className?: string }>
> = {
  history: ClipboardList,
  bell: BellRing,
  qr: QrCode,
  shield: ShieldCheck,
  wrench: Wrench,
};

/** Shared page shell for auth routes supporting editorial split or spacious centered layouts. */
export function AuthShell({
  backHref = "/",
  backLabel = "Volver al inicio",
  variant = "split",
  sidePanel,
  children,
}: AuthShellProps) {
  const isSplit = variant === "split" && Boolean(sidePanel);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-10 sm:py-14 lg:py-16">
        <div
          className={cn(
            "mx-auto px-4 sm:px-6",
            isSplit ? "max-w-5xl lg:px-8" : "max-w-xl"
          )}
        >
          <Link
            href={backHref}
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] transition-colors hover:text-[#023E8A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>

          {isSplit && sidePanel ? (
            <div className="overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white shadow-[0_18px_50px_rgba(2,62,138,0.09)] lg:grid lg:grid-cols-12">
              <aside className="hidden lg:relative lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:overflow-hidden lg:bg-[#023E8A] lg:p-9 lg:text-white">
                <Image
                  src={sidePanel.imageSrc}
                  alt={sidePanel.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 420px, 0px"
                  className={cn(
                    "object-cover opacity-35",
                    sidePanel.imagePosition ?? "object-center"
                  )}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-[#023E8A]/80 via-[#023E8A]/75 to-[#023E8A]/95"
                />

                <div className="relative z-10">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#90E0EF]">
                    {sidePanel.eyebrow}
                  </p>
                  <h2 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white">
                    {sidePanel.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#CAF0F8]">
                    {sidePanel.subtitle}
                  </p>
                </div>

                <ul className="relative z-10 mt-8 space-y-4">
                  {sidePanel.highlights.map((item) => {
                    const Icon = HIGHLIGHT_ICONS[item.icon];
                    return (
                      <li key={item.title} className="flex items-start gap-3">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#90E0EF]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white">
                            {item.title}
                          </p>
                          <p className="text-xs leading-relaxed text-[#CAF0F8]/90">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-11">
                {children}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_18px_50px_rgba(2,62,138,0.08)] sm:p-10">
              {children}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
