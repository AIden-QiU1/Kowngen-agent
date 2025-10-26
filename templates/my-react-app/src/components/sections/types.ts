export interface SectionProps {
  title: string;
  description: string;
  goal: string;
  mode: string;
  onNext?: () => void;
  onWhy?: () => void;
}
