import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#03045E] text-white shadow-sm hover:bg-[#023E8A] active:scale-[0.99]",
        secondary:
          "bg-[#0077B6] text-white shadow-sm hover:bg-[#0096C7] active:scale-[0.99]",
        accent:
          "bg-[#00B4D8] text-[#03045E] hover:bg-[#48CAE4] active:scale-[0.99]",
        outline:
          "border border-[#90E0EF] bg-white text-[#03045E] hover:border-[#0077B6] hover:bg-[#CAF0F8]/35",
        ghost:
          "text-[#03045E] hover:bg-[#CAF0F8]/50",
        white:
          "bg-white text-[#03045E] shadow-sm hover:bg-[#CAF0F8] active:scale-[0.99]",
      },
      size: {
        sm: "h-9 px-4 text-xs",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { buttonVariants };
