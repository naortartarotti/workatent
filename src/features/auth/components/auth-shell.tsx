import type { ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import { Logo } from "@/components/layout/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";

/**
 * Centered card by default. With `image`, the screen splits in two from `lg`: the form on one half,
 * the image filling the other (decorative, hidden on smaller screens).
 */
export function AuthShell({ title, subtitle, children, footer, wide, image }: { title?: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean; image?: StaticImageData }) {
  if (image) {
    return (
      <main className="grid min-h-dvh bg-card lg:grid-cols-2">
        <div className="flex min-w-0 flex-col px-5 py-8 sm:px-10">
          <Logo />
          <div className="mx-auto my-auto w-full max-w-[540px] py-10">
            {title ? <h1 className="text-2xl font-semibold tracking-tight">{title}</h1> : null}
            {subtitle ? <p className="mt-1.5 text-[15px] text-muted-foreground">{subtitle}</p> : null}
            <div className={title || subtitle ? "mt-7" : undefined}>{children}</div>
            {footer ? <div className="mt-8 text-sm text-muted-foreground">{footer}</div> : null}
          </div>
          <div className="flex justify-center">
            <LanguageSwitcher variant="full" />
          </div>
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-0 h-dvh">
            <Image src={image} alt="" fill priority sizes="50vw" placeholder="blur" className="object-cover" />
          </div>
        </div>
      </main>
    );
  }
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className={wide ? "w-full max-w-[620px]" : "w-full max-w-[420px]"}>
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-[2rem] border border-border/60 bg-card p-7 shadow-overlay sm:p-9">
          {title ? <h1 className="text-2xl font-semibold tracking-tight">{title}</h1> : null}
          {subtitle ? <p className="mt-1.5 text-[15px] text-muted-foreground">{subtitle}</p> : null}
          <div className={title || subtitle ? "mt-7" : undefined}>{children}</div>
        </div>
        {footer ? <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div> : null}
        <div className="mt-4 flex justify-center">
          <LanguageSwitcher variant="full" />
        </div>
      </div>
    </main>
  );
}
