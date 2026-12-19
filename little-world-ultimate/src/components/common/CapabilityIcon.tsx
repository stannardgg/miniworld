import {
  Coffee,
  Compass,
  Disc,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  Moon,
  Music,
  Sparkles,
  Sun,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import type { CapabilityIconId } from '../../types/capability';

const ICON_MAP: Record<CapabilityIconId, LucideIcon> = {
  utensils: Utensils,
  disc: Disc,
  headphones: Headphones,
  sparkles: Sparkles,
  heart: Heart,
  coffee: Coffee,
  gamepad: Gamepad2,
  moon: Moon,
  sun: Sun,
  music: Music,
  compass: Compass,
  gift: Gift,
};

interface CapabilityIconProps {
  icon: CapabilityIconId;
  className?: string;
}

export function CapabilityIcon({ icon, className = 'h-5 w-5' }: CapabilityIconProps) {
  const Icon = ICON_MAP[icon] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
