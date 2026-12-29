/** Says that this is a demo. Above the sticky header, so it scrolls away. */
export function DemoNotice({ text }: { text: string }) {
  return (
    <div role="note" className="bg-foreground text-background">
      <p className="page-width py-2 text-center text-xs font-medium text-pretty sm:text-sm">
        {text}
      </p>
    </div>
  );
}
