import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "../../ui/avatar";
import { cn } from "../../../lib/utils";

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
}

const StatCard = ({ label, value, icon }: StatCardProps) => {
  return (
    <div className="flex items-center gap-4 p-4 bg-white border border-neutral-200 rounded-xl shadow-sm dark:bg-card dark:border-zinc-600">
      <Avatar className="size-10 h-12 w-12 rounded-full">
        <AvatarImage src={""} />
        <AvatarFallback className="bg-primary/10 dark:bg-primary/20 text-primary text-sm rounded-full font-semibold">
          {icon}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col">
        <span className="text-lg font-semibold text-neutral-900 dark:text-neutral-50">
          {value}
        </span>
        <span className="text-xs text-neutral-500 font-medium dark:text-neutral-400">
          {label}
        </span>
      </div>
    </div>
  );
};

interface StatsCardsProps {
  items: StatCardProps[];
  className?: string;
}

const StatsCards = ({ items, className }: StatsCardsProps) => {
  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-2", className)}>
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </div>
  );
};

export type { StatCardProps };
export { StatCard };
export default StatsCards;
