"use client";

import "./globals.css";

// Rendered outside the root layout (no i18n provider), so it carries a short trilingual fallback.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-CA">
      <body className="grid min-h-dvh place-items-center bg-background font-sans text-foreground">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p lang="fr-CA" className="my-1">Une erreur s&apos;est produite</p>
          <p lang="pt-BR" className="my-1">Algo deu errado</p>
          <button onClick={reset} className="mt-4 rounded-full bg-button-primary px-5 py-2 text-button-primary-foreground">
            Try again · <span lang="fr-CA">Réessayer</span> · <span lang="pt-BR">Tentar de novo</span>
          </button>
        </div>
      </body>
    </html>
  );
}
