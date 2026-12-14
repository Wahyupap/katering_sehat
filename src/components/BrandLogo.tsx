export function BrandLogo({
  size = 'md',
  showText = true,
}: {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          className="fill-[#EAF7EE] dark:fill-[#142A1E]"
        />
        {/* Daun segar Nusantara di atas mangkuk saji */}
        <path
          d="M20.5 16.5C20.5 11.5 24.5 8.5 29.5 8.5C29.5 13.5 26 16.5 20.5 16.5Z"
          className="fill-[#1B7A43] dark:fill-[#4ADE80]"
        />
        <path
          d="M19 16.5C14.5 16.5 12 13.8 12 10.2C15.8 10.2 19 12.6 19 16.5Z"
          className="fill-[#34A862] dark:fill-[#22C55E]"
        />
        {/* Mangkuk saji */}
        <path
          d="M8.5 19.5H31.5C31.5 26.2 26.5 30.8 20 30.8C13.5 30.8 8.5 26.2 8.5 19.5Z"
          className="stroke-[#1B7A43] dark:stroke-[#4ADE80]"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Kaki mangkuk */}
        <path
          d="M15.5 31.5H24.5"
          className="stroke-[#1B7A43] dark:stroke-[#4ADE80]"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {showText && (
        <span className={`${textSize} font-bold tracking-tight text-[#111815] dark:text-[#EDF2EE]`}>
          SajiSehat
        </span>
      )}
    </span>
  );
}
