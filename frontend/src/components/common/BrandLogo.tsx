import React from "react";
import { BRANDING } from "../../config/branding";
import { LOGO_ASSETS } from "../../assets/logo";

export type LogoVariant = "full" | "icon";
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";

export interface BrandLogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  width?: number | string;
  height?: number | string;
  className?: string;
  alt?: string;
  title?: string;
  priority?: boolean;
  decorative?: boolean;
}

const sizeStyles: Record<LogoVariant, Record<LogoSize, { className: string }>> = {
  full: {
    xs: { className: "w-[130px] h-[130px]" },
    sm: { className: "w-[160px] h-[160px]" },
    md: { className: "w-[190px] h-[190px]" },
    lg: { className: "w-[250px] h-[250px]" },
    xl: { className: "w-[320px] h-[320px]" },
  },
  icon: {
    xs: { className: "w-7 h-7" },
    sm: { className: "w-8 h-8" },
    md: { className: "w-10 h-10" },
    lg: { className: "w-11 h-11" },
    xl: { className: "w-12 h-12" },
  },
};

/**
 * Theme-aware brand mark. SVG is masked with a high-contrast gold so the
 * thin mark stays readable on light cream and dark charcoal surfaces.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = "full",
  size = "md",
  width,
  height,
  className = "",
  alt = BRANDING.LOGO_ALT,
  title = BRANDING.LOGO_TITLE,
  priority = true,
  decorative = false,
}) => {
  const isIconVariant = variant === "icon";
  const src = isIconVariant ? LOGO_ASSETS.ICON : LOGO_ASSETS.FULL;
  const defaultSize = sizeStyles[variant]?.[size] || sizeStyles.full.md;

  const inlineSize: React.CSSProperties = {};
  if (width !== undefined) inlineSize.width = width;
  if (height !== undefined) inlineSize.height = height;

  return (
    <span
      role={decorative ? "presentation" : "img"}
      aria-label={decorative ? undefined : alt}
      aria-hidden={decorative || undefined}
      title={title}
      className={[
        "inline-block shrink-0 select-none bg-[#9a7210] transition-[background-color,opacity] duration-200 dark:bg-[#e3c467]",
        defaultSize.className,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        ...inlineSize,
        WebkitMaskImage: `url(${src})`,
        maskImage: `url(${src})`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
      data-priority={priority ? "true" : undefined}
    />
  );
};

export default BrandLogo;
