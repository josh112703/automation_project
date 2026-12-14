import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-8 w-8", className)}
    >
      <rect x="2" y="2" width="44" height="44" rx="12" fill="currentColor" />
      <path
        d="M13.5 15.5C13.5 13.8431 14.8431 12.5 16.5 12.5H31.5C33.1569 12.5 34.5 13.8431 34.5 15.5V27.5C34.5 29.1569 33.1569 30.5 31.5 30.5H22.8L16 35V30.5H16.5C14.8431 30.5 13.5 29.1569 13.5 27.5V15.5Z"
        fill="white"
      />
      <circle cx="21" cy="21.5" r="2" fill="#6346D8" />
      <circle cx="27" cy="21.5" r="2" fill="#FF9C76" />
      <path
        d="M18.5 26H29.5"
        stroke="#6346D8"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="38" cy="38" r="7" fill="#DBF7E7" stroke="#201B2E" strokeWidth="2" />
      <path
        d="M35 38L37.1 40L41.5 35.5"
        stroke="#176044"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
