import type { ComponentType } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  Cpu,
  Folder,
  Gamepad2,
  Globe,
  Grid2x2,
  Image,
  Laptop,
  Layers,
  Monitor,
  Music,
  Package,
  Shield,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';

export interface TaxonomyIconChoice {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export const TAXONOMY_ICON_CHOICES: TaxonomyIconChoice[] = [
  { id: 'smartphone', label: 'Điện thoại', icon: Smartphone },
  { id: 'tablet', label: 'Máy tính bảng', icon: Tablet },
  { id: 'laptop', label: 'Laptop', icon: Laptop },
  { id: 'monitor', label: 'Máy tính bàn', icon: Monitor },
  { id: 'globe', label: 'Web', icon: Globe },
  { id: 'terminal', label: 'CLI / Terminal', icon: Terminal },
  { id: 'package', label: 'Thư viện / Gói', icon: Package },
  { id: 'wrench', label: 'Tiện ích', icon: Wrench },
  { id: 'image', label: 'Ảnh & Video', icon: Image },
  { id: 'zap', label: 'Năng suất', icon: Zap },
  { id: 'shield', label: 'Bảo mật', icon: Shield },
  { id: 'code', label: 'Lập trình', icon: Code2 },
  { id: 'cpu', label: 'Hệ thống', icon: Cpu },
  { id: 'layers', label: 'Đa lớp', icon: Layers },
  { id: 'sparkles', label: 'Nổi bật / AI', icon: Sparkles },
  { id: 'music', label: 'Âm thanh', icon: Music },
  { id: 'gamepad', label: 'Giải trí / Game', icon: Gamepad2 },
  { id: 'book', label: 'Học tập', icon: BookOpen },
  { id: 'grid', label: 'Tổng hợp', icon: Grid2x2 },
  { id: 'compass', label: 'Khám phá', icon: Compass },
  { id: 'folder', label: 'Tệp tin', icon: Folder },
];

const ICON_MAP = new Map<string, ComponentType<{ className?: string }>>(
  TAXONOMY_ICON_CHOICES.map((c) => [c.id, c.icon])
);

export function getTaxonomyIcon(name?: string | null): ComponentType<{ className?: string }> {
  if (!name) return Layers;
  return ICON_MAP.get(name.toLowerCase()) ?? Layers;
}
