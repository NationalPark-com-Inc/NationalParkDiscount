"use client";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/deals/", label: "Deals" },
  { href: "/parks/", label: "Parks" },
  { href: "/for-businesses/", label: "For businesses" },
  { href: "/account/", label: "My vouchers" },
];

export default function NavLinks() {
  const path = usePathname() ?? "/";
  return (
    <ul>
      {NAV.map((n) => (
        <li key={n.href}>
          <a href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined}>{n.label}</a>
        </li>
      ))}
    </ul>
  );
}
