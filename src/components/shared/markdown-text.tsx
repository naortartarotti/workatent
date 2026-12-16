import Markdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import { cn } from "@/lib/utils";

/**
 * Renders user-authored Markdown (job descriptions) with a small allow-list: paragraphs, h2/h3,
 * bold, italic, lists, links and line breaks. Raw HTML is never rendered (no rehype-raw); anything
 * else (code, quotes, images, tables) is unwrapped to its text. Single line breaks are kept, so
 * plain-text descriptions read as before. Works in Server and Client Components.
 */
const ALLOWED = ["p", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "em", "ul", "ol", "li", "a", "br"];

const heading2 = "mt-4 mb-1.5 text-[15px] font-semibold text-foreground first:mt-0";
const heading3 = "mt-3 mb-1 text-sm font-semibold text-foreground first:mt-0";

const components: Components = {
  h1: ({ children }) => <h2 className={heading2}>{children}</h2>,
  h2: ({ children }) => <h2 className={heading2}>{children}</h2>,
  h3: ({ children }) => <h3 className={heading3}>{children}</h3>,
  h4: ({ children }) => <h3 className={heading3}>{children}</h3>,
  h5: ({ children }) => <h3 className={heading3}>{children}</h3>,
  h6: ({ children }) => <h3 className={heading3}>{children}</h3>,
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 ps-5 marker:text-muted-foreground first:mt-0 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 ps-5 marker:text-muted-foreground first:mt-0 last:mb-0">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
  a: ({ href, children }) => !href ? <span>{children}</span> : (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-foreground underline underline-offset-4">
      {children}
    </a>
  ),
};

/** Only http(s) and mailto links survive; anything else renders as plain text. */
function safeUrl(url: string): string | null {
  return /^(https?:|mailto:)/i.test(url.trim()) ? url : null;
}

export function MarkdownText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("text-sm leading-relaxed break-words whitespace-normal text-muted-foreground", className)}>
      <Markdown
        remarkPlugins={[remarkBreaks]}
        allowedElements={ALLOWED}
        unwrapDisallowed
        skipHtml
        urlTransform={(url) => safeUrl(url) ?? ""}
        components={components}
      >
        {text}
      </Markdown>
    </div>
  );
}
