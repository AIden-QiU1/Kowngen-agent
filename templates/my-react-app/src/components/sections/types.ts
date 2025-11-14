export interface SectionProps {
  title: string;
  description: string;
  goal: string;
  mode: string;
  onNext?: () => void;
  onWhy?: () => void;
}

export interface ConceptVideo {
  title: string;
  description: string;
  videoUrl: string;
  thumbnail: string;
}

export interface SectionPropsWithConcepts extends SectionProps {
  conceptVideos?: ConceptVideo[];
}
