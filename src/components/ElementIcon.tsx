import { Flame, Zap, Mountain, Droplets, MoonStar } from 'lucide-react';
import { ElementType } from '../types/game';
import { ELEMENT_META } from '../data/characters24';

interface ElementIconProps {
  element: ElementType;
  size?: number;
  className?: string;
}

export function ElementIcon({ element, size = 14, className = '' }: ElementIconProps) {
  const color = ELEMENT_META[element].colorText;
  const cls = `${color} shrink-0 ${className}`;

  switch (element) {
    case 'pyro':
      return <Flame size={size} className={cls} aria-hidden="true" />;
    case 'volt':
      return <Zap size={size} className={cls} aria-hidden="true" />;
    case 'terra':
      return <Mountain size={size} className={cls} aria-hidden="true" />;
    case 'hydro':
      return <Droplets size={size} className={cls} aria-hidden="true" />;
    case 'void':
      return <MoonStar size={size} className={cls} aria-hidden="true" />;
  }
}
