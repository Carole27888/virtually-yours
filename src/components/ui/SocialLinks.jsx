import { SafeLink } from "./Placeholder.jsx";
import { FacebookIcon, InstagramIcon, LinkedInIcon, RedditIcon, TikTokIcon } from "../../lib/icons.jsx";
import { isPlaceholder, site } from "../../data/site.js";

/**
 * The social networks, in display order. Links come from `socials` in
 * src/data/site.js. A link still set to a [PLACEHOLDER] shows but is not
 * clickable; a link set to null is left out.
 * color: each network's own brand colour (Instagram and TikTok draw their own).
 */
export const socials = [
  { label: "Instagram", href: site.socials.instagram, Icon: InstagramIcon },
  { label: "Facebook", href: site.socials.facebook, Icon: FacebookIcon, color: "#1877F2" },
  { label: "LinkedIn", href: site.socials.linkedin, Icon: LinkedInIcon, color: "#0A66C2" },
  { label: "TikTok", href: site.socials.tiktok, Icon: TikTokIcon },
  { label: "Reddit", href: site.socials.reddit, Icon: RedditIcon, color: "#FF4500" },
].filter((s) => s.href);

/** Networks that have a real link. */
export const liveSocials = socials.filter((s) => !isPlaceholder(s.href));

/** A row of round, brand-coloured social icons. */
export function SocialIcons({ items = socials, className = "", iconClassName = "size-10", onClick }) {
  return (
    <ul className={`flex gap-3 ${className}`} aria-label="Social media">
      {items.map(({ label, href, Icon, color }) => (
        <li key={label}>
          <SafeLink
            href={href}
            aria-label={isPlaceholder(href) ? `${label} (coming soon)` : label}
            placeholderClassName=""
            style={{ color }}
            onClick={onClick}
            className={`flex items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-md ${iconClassName}`}
          >
            <Icon className="size-1/2" brand />
          </SafeLink>
        </li>
      ))}
    </ul>
  );
}
