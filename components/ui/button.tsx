import {cva} from "class-variance-authority";
import {clsx} from "clsx";
import {twMerge} from "tailwind-merge";
export const buttonVariants=cva("button",{variants:{variant:{primary:"primary",secondary:"secondary",plain:"plain"}},defaultVariants:{variant:"secondary"}});
export function Button({variant,className,...props}:React.ComponentProps<"button">&{variant?:"primary"|"secondary"|"plain"}){
  return <button className={twMerge(clsx(buttonVariants({variant}),className))} {...props}/>;
}
