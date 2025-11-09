export interface SectionProps {
  title: string;
  description: string;
  goal: string;
  mode: string;
  onNext?: () => void;
  onWhy?: () => void;
}

export interface VideoSegment {
  type: "intro" | "concept" | "demo" | "summary";
  url: string;
  thumbnail?: string;
  duration: number;
  order: number;
}

export interface VideoSectionProps extends SectionProps {
  videos?: VideoSegment[];
  combinedVideoUrl?: string;
  sectionIndex: number;
}
