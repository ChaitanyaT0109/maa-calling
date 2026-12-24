import { Logo } from "@/components/brand/Logo";
import { NavLink } from "@/components/motion/NavLink";

/** Short labels on a phone, full labels from tablet width up. */
function Label({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Logo />
        <nav
          aria-label="Main"
          className="flex items-center gap-2.5 whitespace-nowrap sm:gap-7"
        >
          <NavLink href="/family">
            <Label short="Family" full="Family page" />
          </NavLink>
          <NavLink href="/call/amma">
            <Label short="Amma" full="Amma's phone" />
          </NavLink>
          <NavLink href="/radio">Radio</NavLink>
        </nav>
      </div>
    </header>
  );
}
