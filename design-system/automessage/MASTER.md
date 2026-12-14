# AutoMessage Design System

**Product:** AutoMessage, a small-business inbox and appointment scheduling tool.
**Direction:** Minimal, practical workspace with the existing purple brand accent. Use familiar patterns and let real messages, settings, and booking information provide the visual interest.

## Foundations

### Color tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| Background | `#f8f8f6` | `#1d1d21` | App canvas |
| Foreground | `#25252b` | `#f3f2ef` | Main text |
| Card | `#ffffff` | `#25252a` | Raised content surfaces |
| Primary | `#5141b8` | `#b8afff` | Main action and selected state |
| Primary foreground | `#ffffff` | `#211d3a` | Text on primary |
| Muted | `#f0efec` | `#2b2b30` | Quiet surfaces |
| Muted foreground | `#62626b` | `#c0bec6` | Supporting text |
| Border | `#e2e1dc` | `#414147` | Dividers and control edges |
| Destructive | `#dc2626` | `#ef4444` | Errors and destructive actions |

The CSS variables in `app/globals.css` are authoritative. Do not add a second accent palette for individual sections.

### Type and spacing

- Use the self-hosted Geist sans and Geist Mono fonts already configured in `app/layout.tsx`.
- Use regular or semibold weights. Reserve bold for short labels and data values.
- Use a readable 16px base on inputs and body text, with 1.5 line height for paragraphs.
- Keep content centered within `max-w-6xl`; use narrower measures for forms and long-form documents.
- Use a consistent 8px spacing rhythm. Keep page sections distinct with space and dividers.

### Surfaces and controls

- Cards use a white or dark surface, a thin border, and an 8px radius. Avoid default shadows.
- Use filled primary buttons for the main action and outlined buttons for secondary actions.
- Inputs, selects, and text areas share a 40px minimum height, neutral border, and visible focus ring.
- Use separators to organize lists, settings, and document pages. Avoid wrapping every item in its own card.
- Use the existing Lucide icon set at consistent 16–20px sizes. Icons support visible labels; they do not replace them.

## Product patterns

- **Navigation:** full-width top bar; align its content with the page container. Keep active and hover states quiet and visible.
- **Dashboard:** show real counts and recent activity. Never invent health, connection, or usage metrics.
- **Templates and settings:** group related controls; use clear labels, helper text, and inline success/error messages.
- **Simulator and sample content:** label sample data clearly. Do not imply that a message was sent or an appointment was created.
- **Marketing:** plainly explain the product, show the conversation example, then describe setup and day-to-day capabilities.
- **Legal and support:** use editorial headings, readable text measures, and simple dividers rather than decorative feature cards.

## Motion and accessibility

- Keep the interface static by default; use 150–200ms color transitions for interaction feedback only.
- Respect `prefers-reduced-motion` for loading indicators and any other animation.
- Preserve visible keyboard focus and 44px or larger primary touch targets.
- Maintain readable contrast in both color schemes. Never use color alone to communicate status.
- Keep layouts usable at 390px, 768px, 1024px, and 1440px without horizontal scrolling.
